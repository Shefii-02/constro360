<?php

declare(strict_types=1);

namespace App\Modules\Company\Contractor\Http\Resources;

use App\Modules\Company\Shared\Services\FeatureAccessService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class ContractorResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        /** @var FeatureAccessService $access */
        $access = app(FeatureAccessService::class);

        return [
            'id' => $this->id,
            'name' => $this->name,
            'trade_type' => $this->trade_type,
            'contact_info' => $this->contact_info,
            'status' => $this->status,
            'average_rating' => $this->when(
                $access->isFeatureEnabled('CONTRACTOR.CONTRACTOR_EVALUATION'),
                fn () => $this->averageRating()
            ),
            'work_orders_count' => $this->whenCounted('workOrders'),
        ];
    }
}
