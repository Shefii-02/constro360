<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class LeadActivityResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type,
            'scheduled_at' => $this->scheduled_at?->toIso8601String(),
            'completed_at' => $this->completed_at?->toIso8601String(),
            'outcome' => $this->outcome,
            'location' => $this->location,
            'attendees' => $this->attendees,
            'notes' => $this->notes,
        ];
    }
}
