<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class RfqResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'project_id' => $this->project_id,
            'title' => $this->title,
            'due_date' => $this->due_date?->toDateString(),
            'status' => $this->status,
            'vendors' => $this->whenLoaded('vendors', fn () => $this->vendors->map(fn ($v) => [
                'id' => $v->id,
                'name' => $v->name,
                'invited_at' => $v->pivot->invited_at,
            ])),
            'quotations' => $this->whenLoaded('quotations', fn () => $this->quotations->map(fn ($q) => [
                'id' => $q->id,
                'vendor_id' => $q->vendor_id,
                'vendor_name' => $q->vendor?->name,
                'total_amount' => $q->total_amount,
                'status' => $q->status,
            ])),
        ];
    }
}
