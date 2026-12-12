<?php

declare(strict_types=1);

namespace App\Modules\Company\ApprovalWorkflow\Models;

use App\Models\Role;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ApprovalLevel extends Model
{
    public $timestamps = false;

    protected $fillable = ['workflow_id', 'sequence', 'approver_role_id', 'escalation_hours'];

    public function workflow(): BelongsTo
    {
        return $this->belongsTo(ApprovalWorkflow::class, 'workflow_id');
    }

    public function approverRole(): BelongsTo
    {
        return $this->belongsTo(Role::class, 'approver_role_id');
    }
}
