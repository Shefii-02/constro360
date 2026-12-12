<?php

declare(strict_types=1);

namespace App\Modules\Company\Warehouse\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Warehouse records carry no gated fields, so one resource shapes them all
 * from the model's attributes and loaded relations.
 */
final class WarehouseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return parent::toArray($request);
    }
}
