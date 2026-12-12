<?php

declare(strict_types=1);

namespace App\Modules\Company\Procurement\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class PoItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'material' => $this->whenLoaded('material', fn () => [
                'id' => $this->material->id,
                'name' => $this->material->name,
                'unit' => $this->material->unit,
            ]),
            'quantity' => $this->quantity,
            'rate' => $this->rate,
            'amount' => $this->amount,
            'received_qty' => $this->when(
                $this->relationLoaded('purchaseOrder'),
                fn () => $this->purchaseOrder->totalReceivedFor($this->id)
            ),
        ];
    }
}
