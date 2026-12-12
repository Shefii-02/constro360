<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class InspectionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'project_id' => $this->project_id,
            'type' => $this->type,
            'inspection_date' => $this->inspection_date?->toDateString(),
            'status' => $this->status,
            'inspector' => $this->whenLoaded('inspector', fn () => $this->inspector ? [
                'id' => $this->inspector->id,
                'name' => $this->inspector->name,
            ] : null),
            'checklist_items' => $this->whenLoaded('checklistItems', fn () => $this->checklistItems->map(fn ($i) => [
                'item_text' => $i->item_text,
                'result' => $i->result,
                'remarks' => $i->remarks,
            ])),
            'ncrs' => $this->whenLoaded('ncrs', fn () => $this->ncrs->map(fn ($n) => [
                'id' => $n->id,
                'description' => $n->description,
                'severity' => $n->severity,
                'status' => $n->status,
            ])),
        ];
    }
}
