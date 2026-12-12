<?php

declare(strict_types=1);

namespace App\Modules\Company\Procurement\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class GrnResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'grn_number' => $this->grn_number,
            'po_id' => $this->po_id,
            'received_date' => $this->received_date?->toDateString(),
            'items' => $this->whenLoaded('items', fn () => $this->items->map(fn ($i) => [
                'po_item_id' => $i->po_item_id,
                'received_qty' => $i->received_qty,
                'accepted_qty' => $i->accepted_qty,
                'rejected_qty' => $i->rejected_qty,
            ])),
        ];
    }
}
