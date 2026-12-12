<?php

declare(strict_types=1);

namespace App\Modules\Company\ExecutiveBI\Models;

use Illuminate\Database\Eloquent\Model;

class AiAlert extends Model
{
    public $timestamps = false;

    protected $fillable = ['project_id', 'alert_type', 'severity', 'message', 'generated_at', 'resolved'];

    protected $casts = [
        'generated_at' => 'datetime',
        'resolved' => 'boolean',
    ];
}
