<?php

declare(strict_types=1);

namespace App\Modules\Company\ApprovalWorkflow\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class WorkflowResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'module_name' => $this->module_name,
            'name' => $this->name,
            'levels_count' => $this->levels_count,
            'levels' => $this->whenLoaded('levels', fn () => $this->levels->map(fn ($l) => [
                'sequence' => $l->sequence,
                'approver_role_id' => $l->approver_role_id,
                'escalation_hours' => $l->escalation_hours,
            ])),
        ];
    }
}
