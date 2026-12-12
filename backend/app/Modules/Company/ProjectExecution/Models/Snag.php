<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Models;

use App\Models\User;
use App\Modules\Company\Mobile\Models\SiteMedia;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/** A defect / punch-list item found during inspection or before handover. */
class Snag extends Model
{
    use SoftDeletes;

    public const CATEGORIES = ['civil', 'finishing', 'electrical', 'plumbing', 'mep', 'carpentry', 'painting', 'external', 'safety', 'other'];

    public const PRIORITIES = ['low', 'medium', 'high', 'critical'];

    /** open -> in progress -> fixed (by the contractor) -> closed (verified by the inspector); anything can be reopened. */
    public const STATUS_FLOW = [
        'open' => ['in_progress', 'fixed'],
        'in_progress' => ['fixed', 'open'],
        'fixed' => ['closed', 'open'],
        'closed' => ['open'],
    ];

    protected $fillable = [
        'project_id', 'seq', 'title', 'description', 'location', 'category', 'priority', 'status',
        'raised_by', 'assigned_to', 'due_date', 'fixed_at', 'closed_at', 'closed_by',
    ];

    protected $casts = ['due_date' => 'date:Y-m-d', 'fixed_at' => 'datetime', 'closed_at' => 'datetime'];

    public function getCodeAttribute(): string
    {
        return sprintf('SNAG-%04d', $this->seq);
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function raisedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'raised_by');
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function events(): HasMany
    {
        return $this->hasMany(SnagEvent::class)->orderBy('id');
    }

    public function media(): HasMany
    {
        return $this->hasMany(SiteMedia::class, 'related_id')->where('related_type', 'snag');
    }
}
