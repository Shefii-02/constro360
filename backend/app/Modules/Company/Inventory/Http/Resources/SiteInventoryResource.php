<?php

declare(strict_types=1);

namespace App\Modules\Company\Inventory\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class SiteInventoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'project_id' => $this->project_id,
            'material' => $this->whenLoaded('material', fn () => [
                'id' => $this->material->id,
                'code' => $this->material->code,
                'name' => $this->material->name,
                'unit' => $this->material->unit,
            ]),
            'quantity_on_hand' => $this->quantity_on_hand,
            'below_reorder_level' => $this->isBelowReorderLevel(),
            'last_updated' => $this->last_updated?->toIso8601String(),
        ];
    }
}
