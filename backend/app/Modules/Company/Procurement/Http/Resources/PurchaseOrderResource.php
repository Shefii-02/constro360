<?php

declare(strict_types=1);

namespace App\Modules\Company\Procurement\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class PurchaseOrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'po_number' => $this->po_number,
            'status' => $this->status,
            'approval' => $this->resource->getAttribute('approval'),
            'total_amount' => $this->total_amount,
            'vendor' => $this->whenLoaded('vendor', fn () => [
                'id' => $this->vendor->id,
                'name' => $this->vendor->name,
            ]),
            'requisition_id' => $this->requisition_id,
            'items' => PoItemResource::collection($this->whenLoaded('items')),
        ];
    }
}
