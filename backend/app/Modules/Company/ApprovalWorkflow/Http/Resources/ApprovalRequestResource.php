<?php

declare(strict_types=1);

namespace App\Modules\Company\ApprovalWorkflow\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class ApprovalRequestResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'workflow_id' => $this->workflow_id,
            'reference_type' => $this->reference_type,
            'reference_id' => $this->reference_id,
            'current_level' => $this->current_level,
            'status' => $this->status,
            'actions' => $this->whenLoaded('actions', fn () => $this->actions->map(fn ($a) => [
                'action' => $a->action,
                'actor_id' => $a->actor_id,
                'acted_at' => $a->acted_at?->toIso8601String(),
                'remarks' => $a->remarks,
                'channel' => $a->channel,
            ])),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
