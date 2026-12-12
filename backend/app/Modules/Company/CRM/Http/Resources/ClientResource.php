<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class ClientResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'client_code' => $this->client_code,
            'name' => $this->name,
            'type' => $this->type,
            'client_type' => $this->client_type,
            'company_name' => $this->company_name,
            'email' => $this->email,
            'phone' => $this->phone,
            'website' => $this->website,
            'gstin' => $this->gstin,
            'pan' => $this->pan,
            'tax_type' => $this->tax_type,
            'tax_number' => $this->tax_number,
            'industry' => $this->industry,
            'source' => $this->source,
            'notes' => $this->notes,
            'billing_address' => $this->billing_address,
            'status' => $this->status,
            'contacts' => $this->whenLoaded('contacts'),
            'projects_count' => $this->when(isset($this->projects_count), fn () => (int) $this->projects_count),
            'outstanding' => $this->when(isset($this->outstanding), fn () => round((float) $this->outstanding, 2)),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
