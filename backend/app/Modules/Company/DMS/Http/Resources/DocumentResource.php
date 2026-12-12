<?php

declare(strict_types=1);

namespace App\Modules\Company\DMS\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class DocumentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'project_id' => $this->project_id,
            'category' => $this->category,
            'title' => $this->title,
            'file_url' => $this->file_url,
            'version' => $this->version,
            'uploaded_by' => $this->whenLoaded('uploadedBy', fn () => $this->uploadedBy ? [
                'id' => $this->uploadedBy->id,
                'name' => $this->uploadedBy->name,
            ] : null),
            'versions' => $this->whenLoaded('versions'),
            'approvals' => $this->whenLoaded('approvals'),
            'uploaded_at' => $this->uploaded_at?->toIso8601String(),
        ];
    }
}
