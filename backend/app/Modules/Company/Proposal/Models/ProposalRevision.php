<?php

declare(strict_types=1);

namespace App\Modules\Company\Proposal\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProposalRevision extends Model
{
    public $timestamps = false;

    protected $fillable = ['proposal_id', 'version_no', 'changes_summary', 'file_url', 'created_at'];

    protected $casts = ['created_at' => 'datetime'];

    public function proposal(): BelongsTo
    {
        return $this->belongsTo(Proposal::class);
    }
}
