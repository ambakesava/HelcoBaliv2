import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../pages/dashboardApi';

function timeLabel(iso) {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
  } catch {
    return '';
  }
}

export default function ChatWidget({ user }) {
  const [open, setOpen] = useState(false);
  const [threads, setThreads] = useState([]);
  const [unread, setUnread] = useState(0);
  const [activeStoreId, setActiveStoreId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const bodyRef = useRef(null);

  const isAdmin = user?.role === 'admin';

  const loadThreads = useCallback(async () => {
    try {
      const data = await api.chats();
      setThreads(data.threads || []);
      setUnread(data.unread || 0);
    } catch { /* abaikan */ }
  }, []);

  const loadMessages = useCallback(async (storeId) => {
    try {
      const data = await api.chatMessages(storeId);
      setMessages(data.messages || []);
      const meta = await api.chats();
      setThreads(meta.threads || []);
      setUnread(meta.unread || 0);
    } catch { /* abaikan */ }
  }, []);

  useEffect(() => {
    loadThreads();
    const id = window.setInterval(loadThreads, 4000);
    return () => window.clearInterval(id);
  }, [loadThreads]);

  useEffect(() => {
    setActiveStoreId((prev) => {
      if (isAdmin) {
        if (prev && threads.some((thread) => thread.storeId === prev)) return prev;
        return threads[0]?.storeId ?? null;
      }
      return prev ?? threads[0]?.storeId ?? null;
    });
  }, [threads, isAdmin]);

  useEffect(() => {
    if (!open || !activeStoreId) { setMessages([]); return undefined; }
    loadMessages(activeStoreId);
    const id = window.setInterval(() => loadMessages(activeStoreId), 4000);
    return () => window.clearInterval(id);
  }, [open, activeStoreId, loadMessages]);

  useEffect(() => {
    const el = bodyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, open]);

  async function send(event) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || !activeStoreId || sending) return;
    setSending(true);
    setError('');
    try {
      await api.sendChat(activeStoreId, body);
      setDraft('');
      await loadMessages(activeStoreId);
    } catch (err) {
      setError(err.message || 'Gagal mengirim pesan.');
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      {!open ? (
        <button className="hb-chat-fab" type="button" aria-label="Buka chat" onClick={() => setOpen(true)}>
          <i className="bi bi-chat-dots" aria-hidden="true" />
          {unread > 0 && <span className="hb-chat-badge" aria-label={`${unread} pesan belum dibaca`}>{unread > 99 ? '99+' : unread}</span>}
        </button>
      ) : (
        <div className="hb-chat-panel" role="dialog" aria-modal="true" aria-label="Chat">
          <div className="hb-chat-header">
            <div className="hb-chat-title">
              {isAdmin && threads.length ? (
                <select className="hb-chat-store" value={activeStoreId ?? ''} onChange={(event) => setActiveStoreId(event.target.value)} aria-label="Pilih gerai">
                  {threads.map((thread) => <option key={thread.storeId} value={thread.storeId}>{thread.storeName}</option>)}
                </select>
              ) : <span>{threads[0]?.storeName || 'Chat HelcoBali'}</span>}
            </div>
            <button className="hb-icon-button" type="button" aria-label="Tutup chat" onClick={() => setOpen(false)}><i className="bi bi-x-lg" aria-hidden="true" /></button>
          </div>
          <div className="hb-chat-body" ref={bodyRef}>
            {!activeStoreId ? <p className="hb-muted hb-chat-empty">Belum ada gerai untuk diajak chat.</p>
              : messages.length === 0 ? <p className="hb-muted hb-chat-empty">Belum ada pesan. Mulai percakapan.</p>
                : messages.map((message) => {
                  const mine = message.fromRole === user?.role;
                  return (
                    <div key={message.id} className={`hb-chat-msg ${mine ? 'hb-chat-mine' : 'hb-chat-theirs'}`}>
                      <div className="hb-chat-bubble">{message.body}</div>
                      <span className="hb-chat-time">{timeLabel(message.createdAt)}</span>
                    </div>
                  );
                })}
          </div>
          <form className="hb-chat-input" onSubmit={send}>
            {error && <span className="hb-chat-error">{error}</span>}
            <input className="form-control" type="text" maxLength={1000} placeholder="Tulis pesan…" value={draft} onChange={(event) => setDraft(event.target.value)} aria-label="Tulis pesan" />
            <button className="btn hb-btn-gold" type="submit" disabled={!draft.trim() || sending}>Kirim</button>
          </form>
        </div>
      )}
    </>
  );
}
