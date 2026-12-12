<?php

declare(strict_types=1);

namespace App\Modules\Company\Proposal\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProposalApproval extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'proposal_id', 'approver_id', 'approver_type', 'status',
        'approved_at', 'signature_url', 'ip_address',
    ];

    protected $casts = ['approved_at' => 'datetime'];

    public function proposal(): BelongsTo
    {
        return $this->belongsTo(Proposal::class);
    }
}
