<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Models;

use App\Models\LeadDocument;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LeadActivity extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'lead_id',
        'type',
        'scheduled_at',
        'completed_at',
        'outcome',
        'location',
        'attendees',
        'notes',
        'created_by',
        'created_at',
        'scheduled_at',
        'completed_at',
        'location',
        'attendees',
        'notes',
    ];

    protected $casts = [
        'activity_at' => 'datetime',
        'next_follow_up_at' => 'datetime',
        'scheduled_at' => 'datetime',
        'completed_at' => 'datetime',
        'created_at' => 'datetime',
    ];

    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class);
    }

    public function assignedTo()
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }


    public function documents()
    {
        return $this->hasMany(LeadDocument::class);
    }
}
