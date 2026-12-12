<?php

declare(strict_types=1);

namespace App\Modules\Company\Finance\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class ExpenseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'project_id' => $this->project_id,
            'project' => $this->whenLoaded('project', fn () => $this->project ? ['id' => $this->project->id, 'name' => $this->project->name] : null),
            'cost_center' => $this->whenLoaded('costCenter', fn () => $this->costCenter ? ['id' => $this->costCenter->id, 'code' => $this->costCenter->code, 'name' => $this->costCenter->name] : null),
            'submitted_by' => $this->whenLoaded('submittedBy', fn () => $this->submittedBy ? ['id' => $this->submittedBy->id, 'name' => $this->submittedBy->name] : null),
            'category' => $this->category,
            'description' => $this->description,
            'vendor_name' => $this->vendor_name,
            'bill_no' => $this->bill_no,
            'amount' => $this->amount,
            'payment_mode' => $this->payment_mode,
            'expense_date' => $this->expense_date?->toDateString(),
            'status' => $this->status,
            'rejection_reason' => $this->rejection_reason,
            'approval' => $this->resource->getAttribute('approval'),
        ];
    }
}
