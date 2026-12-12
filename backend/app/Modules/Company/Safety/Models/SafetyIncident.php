<?php

declare(strict_types=1);

namespace App\Modules\Company\Safety\Models;

use App\Models\User;
use App\Modules\Company\ProjectExecution\Models\Project;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class SafetyIncident extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'incident_no', 'project_id', 'type', 'severity', 'occurred_at', 'location', 'description',
        'injured_count', 'lost_time', 'reported_by', 'status', 'investigator_id', 'root_cause',
        'corrective_action', 'action_due_date', 'closed_at',
    ];

    protected $casts = [
        'occurred_at' => 'datetime',
        'closed_at' => 'datetime',
        'action_due_date' => 'date:Y-m-d',
        'lost_time' => 'boolean',
    ];

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function reporter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reported_by');
    }

    public function investigator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'investigator_id');
    }
}
