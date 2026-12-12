<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LabourRateResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,

            'labour_type_id' => $this->labour_type_id,

            'labour_type' => $this->whenLoaded(
                'labourType',
                fn () => [
                    'id' => $this->labourType->id,
                    'code' => $this->labourType->code,
                    'name' => $this->labourType->name,
                    'unit' => $this->labourType->unit,
                ]
            ),

            'rate' => (float) $this->rate,

            'effective_from' => $this->effective_from?->format('Y-m-d'),

            'effective_to' => $this->effective_to?->format('Y-m-d'),

            'source' => $this->source,

            'notes' => $this->notes,

            'status' => $this->status,

            'created_at' => $this->created_at?->toISOString(),

            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
