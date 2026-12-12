<?php

declare(strict_types=1);

namespace App\Modules\Company\Platform\Models;

use Illuminate\Database\Eloquent\Model;

class Integration extends Model
{
    public $timestamps = false;

    protected $fillable = ['type', 'config', 'status', 'connected_at'];

    protected $casts = [
        'config' => 'array',
        'connected_at' => 'datetime',
    ];

    // config is expected to hold encrypted values at the application layer —
    // see IntegrationService::store(), which encrypts before persisting.
    protected $hidden = ['config'];
}
