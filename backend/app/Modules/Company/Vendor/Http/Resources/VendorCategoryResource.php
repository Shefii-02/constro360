<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class VendorCategoryResource extends JsonResource
{
    public function toArray(
        Request $request
    ): array {
        return [
            'id' => $this->id,

            'code' => $this->code,

            'name' => $this->name,

            'description' =>
                $this->description,

            'status' =>
                (bool) $this->status,

            'vendor_count' =>
                $this->whenCounted(
                    'vendors'
                ),

            'created_at' =>
                $this->created_at?->toISOString(),

            'updated_at' =>
                $this->updated_at?->toISOString(),

            'deleted_at' =>
                $this->deleted_at?->toISOString(),
        ];
    }
}
