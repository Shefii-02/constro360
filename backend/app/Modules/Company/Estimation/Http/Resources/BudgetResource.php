<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class BudgetResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'project_id' => $this->project_id,
            'boq_id' => $this->boq_id,
            'total_budget' => $this->total_budget,
            'approved_by' => $this->approved_by,
            'approved_at' => $this->approved_at?->toIso8601String(),
            'status' => $this->approved_at ? 'approved' : 'pending',
        ];
    }
}
