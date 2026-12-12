<?php

declare(strict_types=1);

namespace App\Modules\Company\ApprovalWorkflow\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ApprovalRequest extends Model
{
    public $timestamps = false;

    protected $table = 'approval_requests';

    protected $fillable = ['workflow_id', 'reference_type', 'reference_id', 'current_level', 'status', 'created_by', 'created_at'];

    protected $casts = ['created_at' => 'datetime'];

    public function workflow(): BelongsTo
    {
        return $this->belongsTo(ApprovalWorkflow::class, 'workflow_id');
    }

    public function actions(): HasMany
    {
        return $this->hasMany(ApprovalAction::class, 'approval_request_id')->orderBy('acted_at');
    }

    public function currentLevelDefinition(): ?ApprovalLevel
    {
        return $this->workflow->levels()->where('sequence', $this->current_level)->first();
    }
}
