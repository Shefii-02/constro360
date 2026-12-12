<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UserNotification extends Model
{
    protected $table = 'user_notifications';

    protected $fillable = [
        'user_id', 'created_by', 'title', 'message', 'type', 'priority',
        'related_model', 'related_id', 'scheduled_at', 'read_at',
    ];

    protected $casts = ['scheduled_at' => 'datetime', 'read_at' => 'datetime'];

    protected $appends = ['status'];

    public function getStatusAttribute(): string
    {
        return $this->read_at ? 'read' : 'unread';
    }
}
