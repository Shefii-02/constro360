<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Models;

use Illuminate\Database\Eloquent\Model;

class CommunicationLog extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'subject_type', 'subject_id', 'channel', 'direction',
        'summary', 'duration_seconds', 'logged_by', 'logged_at',
    ];

    protected $casts = ['logged_at' => 'datetime'];
}
