<?php

declare(strict_types=1);

namespace App\Modules\Company\Contractor\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class RunningBillResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'work_order_id' => $this->work_order_id,
            'bill_number' => $this->bill_number,
            'period' => $this->period,
            'amount_claimed' => $this->amount_claimed,
            'amount_approved' => $this->amount_approved,
            'retention_percent' => $this->retention_percent,
            'retention_amount' => $this->retention_amount,
            'tds_percent' => $this->tds_percent,
            'tds_amount' => $this->tds_amount,
            'other_deductions' => $this->other_deductions,
            'net_payable' => $this->net_payable,
            'status' => $this->status,
        ];
    }
}
