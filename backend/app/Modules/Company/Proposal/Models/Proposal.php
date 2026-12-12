<?php

declare(strict_types=1);

namespace App\Modules\Company\Proposal\Models;

use App\Modules\Company\CRM\Models\Lead;
use App\Modules\Company\Estimation\Models\Boq;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Proposal extends Model
{
    protected $fillable = [
        'lead_id', 'boq_id', 'proposal_code', 'version',
        'scope_of_work', 'commercial_summary', 'status', 'created_by',
    ];

    protected $casts = [
        'version' => 'integer',
        'commercial_summary' => 'array',
    ];

    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class);
    }

    public function boq(): BelongsTo
    {
        return $this->belongsTo(Boq::class);
    }

    public function revisions(): HasMany
    {
        return $this->hasMany(ProposalRevision::class);
    }

    public function approvals(): HasMany
    {
        return $this->hasMany(ProposalApproval::class);
    }
}
