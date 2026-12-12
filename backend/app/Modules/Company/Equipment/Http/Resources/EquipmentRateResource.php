<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class EquipmentRateResource extends JsonResource
{
    public function toArray(
        Request $request
    ): array {
        return [
            'id' => $this->id,
            'equipment_id' => $this->equipment_id,
            'rate' => $this->rate,
            'effective_from' => $this->effective_from?->format('Y-m-d'),
            'status' => $this->status,
            'created_at' => $this->created_at,
        ];
    }
}
