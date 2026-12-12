<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class WageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'labourer_id' => $this->labourer_id,
            'period_start' => $this->period_start?->toDateString(),
            'period_end' => $this->period_end?->toDateString(),
            'base_amount' => $this->base_amount,
            'overtime_amount' => $this->overtime_amount,
            'deductions' => $this->deductions,
            'net_amount' => $this->net_amount,
            'status' => $this->status,
            'paid_at' => $this->paid_at?->toIso8601String(),
        ];
    }
}
