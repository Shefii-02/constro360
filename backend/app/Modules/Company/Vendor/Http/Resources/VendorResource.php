<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class VendorResource extends JsonResource
{
    public function toArray(
        Request $request
    ): array {
        return [
            'id' => $this->id,

            'code' => $this->code,

            'name' => $this->name,

            'category_id' =>
                $this->category_id,

            'category' =>
                $this->whenLoaded(
                    'category',
                    fn () => new VendorCategoryResource(
                        $this->category
                    )
                ),

            'gstin' =>
                $this->gstin,

            'tax_number' =>
                $this->tax_number,

            'contact_person' =>
                $this->contact_person,

            'email' =>
                $this->email,

            'phone' =>
                $this->phone,

            'alternate_phone' =>
                $this->alternate_phone,

            'address' =>
                $this->address,

            'notes' =>
                $this->notes,

            'status' =>
                $this->status,

            'onboarded_at' =>
                $this->onboarded_at?->toDateString(),

            'created_at' =>
                $this->created_at?->toISOString(),

            'updated_at' =>
                $this->updated_at?->toISOString(),

            'deleted_at' =>
                $this->deleted_at?->toISOString(),
        ];
    }
}
