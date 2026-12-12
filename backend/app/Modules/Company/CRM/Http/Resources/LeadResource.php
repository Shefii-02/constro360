<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Http\Resources;

use App\Modules\Company\Shared\Services\FeatureAccessService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class LeadResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        /** @var FeatureAccessService $access */
        $access = app(FeatureAccessService::class);

        return [
            'id' => $this->id,
            'lead_code' => $this->lead_code,
            'name' => $this->name,
            'phone' => $this->phone,
            'email' => $this->email,
            'inquiry_type' => $this->inquiry_type,
            'status' => $this->status,
            'estimated_value' => $this->estimated_value,
            'notes' => $this->notes,

            // Gated fields — omitted entirely from the payload when the
            // company doesn't have the feature, not just hidden client-side.
            'source' => $this->when(
                $access->isFeatureEnabled('CRM.LEAD_SOURCE_TRACKING'),
                fn () => $this->source ? ['id' => $this->source->id, 'name' => $this->source->name] : null
            ),
            'campaign' => $this->when(
                $access->isFeatureEnabled('CRM.CAMPAIGN_TRACKING'),
                fn () => $this->campaign ? ['id' => $this->campaign->id, 'name' => $this->campaign->name] : null
            ),
            'lost_reason' => $this->when(
                $access->isFeatureEnabled('CRM.LOST_LEAD_ANALYSIS'),
                $this->lost_reason
            ),

            // `key` is 'u:<user id>' or 'e:<employee id>' (employees with no login).
            'assigned_to' => $this->assignedTo ? [
                'id' => $this->assignedTo->id,
                'name' => $this->assignedTo->name,
                'key' => 'u:'.$this->assignedTo->id,
            ] : ($this->assignedEmployee ? [
                'id' => null,
                'name' => $this->assignedEmployee->name,
                'key' => 'e:'.$this->assignedEmployee->id,
            ] : null),

            'activities_count' => $this->whenCounted('activities'),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
