<?php

declare(strict_types=1);

namespace App\Modules\Company\Contractor\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class WorkOrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'project_id' => $this->project_id,
            'contractor' => $this->whenLoaded('contractor', fn () => [
                'id' => $this->contractor->id,
                'name' => $this->contractor->name,
            ]),
            'scope_of_work' => $this->scope_of_work,
            'value' => $this->value,
            'remaining_value' => $this->remainingValue(),
            'retention_percent' => $this->retention_percent,
            'tds_percent' => $this->tds_percent,
            'status' => $this->status,
        ];
    }
}
