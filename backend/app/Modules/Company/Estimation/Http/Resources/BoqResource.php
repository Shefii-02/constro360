<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class BoqResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $items = $this->relationLoaded('items') ? $this->items : null;
        $byCat = fn (string $c) => $items ? round((float) $items->where('category', $c)->sum('amount'), 2) : null;
        $title = $this->title ?: $this->boq_code;

        // Client comes from the project, or from the opportunity raised on the linked lead.
        $opportunity = $this->lead_id
            ? \Illuminate\Support\Facades\DB::table('opportunities')->where('lead_id', $this->lead_id)->whereNull('deleted_at')->latest('id')->first(['id', 'title', 'client_id'])
            : null;
        $client = $this->project?->client
            ? ['id' => $this->project->client->id, 'name' => $this->project->client->name]
            : ($opportunity?->client_id ? ($c = \Illuminate\Support\Facades\DB::table('clients')->where('id', $opportunity->client_id)->first(['id', 'name'])) ? ['id' => $c->id, 'name' => $c->name] : null : null);

        return [
            'id' => $this->id,
            'boq_code' => $this->boq_code,
            'boq_number' => $this->boq_code,
            'title' => $title,
            'name' => $title,
            'description' => $this->description,
            'version' => $this->version,
            'revision' => $this->version,
            'status' => $this->status,
            'project_id' => $this->project_id,
            'lead_id' => $this->lead_id,
            'project_name' => $this->project?->name,
            'lead_name' => $this->lead?->name,
            'client' => $client,
            'opportunity' => $opportunity ? ['id' => $opportunity->id, 'name' => $opportunity->title] : ($this->lead ? ['id' => $this->lead->id, 'name' => $this->lead->name] : null),
            'total_amount' => $items ? round((float) $items->sum('amount'), 2) : $this->totalAmount(),
            'items_count' => $items ? $items->count() : $this->items()->count(),
            'estimated_total_cost' => $items ? round((float) $items->sum('amount'), 2) : $this->totalAmount(),
            'estimated_material_cost' => $byCat('material'),
            'estimated_labour_cost' => $byCat('labour'),
            'estimated_equipment_cost' => $byCat('equipment'),
            'estimated_subcontract_cost' => $byCat('subcontract'),
            'estimated_other_cost' => $byCat('other'),
            'created_by' => $this->whenLoaded('creator', fn () => $this->creator ? ['id' => $this->creator->id, 'name' => $this->creator->name] : null),
            'items' => BoqItemResource::collection($this->whenLoaded('items')),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
