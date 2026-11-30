<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

/**
 * Pesan chat antara staf gerai dan admin. Satu thread = satu storeId.
 * fromRole ('admin' | 'staff') + read menentukan arah & status baca.
 */
class ChatMessage extends Model
{
    protected $collection = 'chat_messages';

    protected $fillable = [
        'storeId',
        'senderId',
        'fromRole',
        'body',
        'read',
        'createdAt',
    ];
}
