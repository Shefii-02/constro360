<?php

declare(strict_types=1);

namespace App\Modules\Company\Safety\Models;

use App\Models\User;
use App\Modules\Company\ProjectExecution\Models\Project;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class SafetyAudit extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'project_id', 'safety_checklist_id', 'type', 'audit_date', 'auditor_id',
        'results', 'score', 'status', 'remarks',
    ];

    protected $casts = ['audit_date' => 'date:Y-m-d', 'results' => 'array', 'score' => 'float'];

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function checklist(): BelongsTo
    {
        return $this->belongsTo(SafetyChecklist::class, 'safety_checklist_id');
    }

    public function auditor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'auditor_id');
    }
}
