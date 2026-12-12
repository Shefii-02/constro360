<?php

declare(strict_types=1);

namespace App\Modules\Company\Mobile\Models;

use Illuminate\Database\Eloquent\Model;

class OfflineSyncQueueItem extends Model
{
    public $timestamps = false;

    protected $table = 'offline_sync_queue';

    protected $fillable = ['user_id', 'action_type', 'payload', 'status', 'created_at', 'synced_at'];

    protected $casts = [
        'payload' => 'array',
        'created_at' => 'datetime',
        'synced_at' => 'datetime',
    ];
}
