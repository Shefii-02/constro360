<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Http\Resources;

use App\Modules\Company\Shared\Services\FeatureAccessService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class BoqItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        /** @var FeatureAccessService $access */
        $access = app(FeatureAccessService::class);

        return [
            'id' => $this->id,
            'boq_id' => $this->boq_id,
            'boq_item_master_id' => $this->boq_item_master_id,
            'item_code' => $this->item_code,
            'code' => $this->item_code,
            'item_no' => $this->item_code,
            'item_type' => $this->category,
            'notes' => $this->notes,
            'estimated_amount' => $this->amount,
            'description' => $this->description,
            'category' => $this->category,
            'unit' => $this->unit,
            'quantity' => $this->quantity,
            'rate' => $this->rate,
            'amount' => $this->amount,
            'rate_analysis' => $this->when(
                $access->isFeatureEnabled('ESTIMATION.RATE_ANALYSIS'),
                fn () => $this->whenLoaded('rateAnalysis')
            ),
            'vendor_comparisons' => $this->when(
                $access->isFeatureEnabled('ESTIMATION.VENDOR_RATE_COMPARISON'),
                fn () => $this->whenLoaded('vendorComparisons')
            ),
        ];
    }
}
