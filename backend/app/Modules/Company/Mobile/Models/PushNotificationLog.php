<?php

declare(strict_types=1);

namespace App\Modules\Company\Mobile\Models;

use Illuminate\Database\Eloquent\Model;

class PushNotificationLog extends Model
{
    public $timestamps = false;

    protected $table = 'push_notifications_log';

    protected $fillable = ['user_id', 'title', 'body', 'data', 'sent_at', 'status'];

    protected $casts = [
        'data' => 'array',
        'sent_at' => 'datetime',
    ];
}
