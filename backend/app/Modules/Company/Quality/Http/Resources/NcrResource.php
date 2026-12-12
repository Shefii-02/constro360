<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class NcrResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'project_id' => $this->project_id,
            'inspection_id' => $this->inspection_id,
            'description' => $this->description,
            'severity' => $this->severity,
            'status' => $this->status,
            'corrective_actions' => $this->whenLoaded('correctiveActions'),
        ];
    }
}
