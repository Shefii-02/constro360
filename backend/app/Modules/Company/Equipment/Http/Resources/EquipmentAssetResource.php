<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Log;

final class EquipmentAssetResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $current = $this->currentAssignment();
        // Log::info($this->activeRate);
        // Log::info($this->rates);
        return [
            'id' => $this->id,

            'code' => $this->code,

            'name' => $this->name,

            'unit' => $this->unit,

            'category' => $this->category,

            'description' => $this->description,

            'ownership_type' => $this->ownership_type,

            'status' => $this->status,

            // Complete rate history
            'rates' =>
            // $this->whenLoaded(
            //     'rates',
            //     fn () =>
                EquipmentRateResource::collection(
                    $this->rates
                ),
            // ),

            // Current active rate
            'active_rate' =>
            // $this->whenLoaded(
            //     'activeRate',
            //     fn() =>
                $this->activeRate
                    ? new EquipmentRateResource(
                        $this->activeRate
                    )
                    : null,
            // ),

            'current_project_id' => $current?->project_id,
        ];
    }
}
