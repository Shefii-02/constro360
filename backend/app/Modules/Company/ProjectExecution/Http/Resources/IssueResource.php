<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class IssueResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'project_id' => $this->project_id,
            'title' => $this->title,
            'description' => $this->description,
            'severity' => $this->severity,
            'status' => $this->status,
            'raised_by' => $this->raised_by,
            'assigned_to' => $this->assigned_to,
        ];
    }
}
