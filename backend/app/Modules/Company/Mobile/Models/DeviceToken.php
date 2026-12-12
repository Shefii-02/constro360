<?php

declare(strict_types=1);

namespace App\Modules\Company\Mobile\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DeviceToken extends Model
{
    public $timestamps = false;

    protected $fillable = ['user_id', 'fcm_token', 'platform', 'registered_at'];

    protected $casts = ['registered_at' => 'datetime'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
