<?php

declare(strict_types=1);

namespace App\Modules\Company\Safety\Http\Resources;

use App\Modules\Company\Safety\Models\PpeCheck;
use App\Modules\Company\Safety\Models\SafetyCertification;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Safety records carry no gated fields, so one resource shapes them all:
 * the model's own attributes/loaded relations plus a few computed fields.
 */
final class SafetyResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $data = parent::toArray($request);

        if ($this->resource instanceof PpeCheck) {
            $data['compliance_percent'] = $this->resource->compliancePercent();
        }
        if ($this->resource instanceof SafetyCertification) {
            $data['status'] = $this->resource->status();
        }

        return $data;
    }
}
