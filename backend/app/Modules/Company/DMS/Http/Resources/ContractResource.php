<?php

declare(strict_types=1);

namespace App\Modules\Company\DMS\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class ContractResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'contract_number' => $this->contract_number,
            'project_id' => $this->project_id,
            'party_type' => $this->party_type,
            'party_id' => $this->party_id,
            'start_date' => $this->start_date?->toDateString(),
            'end_date' => $this->end_date?->toDateString(),
            'file_url' => $this->file_url,
        ];
    }
}
