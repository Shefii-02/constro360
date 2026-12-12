<?php

declare(strict_types=1);

namespace App\Modules\Company\Proposal\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class ProposalResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'proposal_code' => $this->proposal_code,
            'version' => $this->version,
            'status' => $this->status,
            'lead_id' => $this->lead_id,
            'boq_id' => $this->boq_id,
            'scope_of_work' => $this->scope_of_work,
            'commercial_summary' => $this->commercial_summary,
            'revisions' => $this->whenLoaded('revisions'),
            'approvals' => $this->whenLoaded('approvals'),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
