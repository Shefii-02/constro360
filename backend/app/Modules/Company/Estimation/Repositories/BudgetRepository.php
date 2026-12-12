<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Repositories;

use App\Modules\Company\Estimation\Models\Budget;
use App\Modules\Company\Estimation\Repositories\Contracts\BudgetRepositoryInterface;

final class BudgetRepository implements BudgetRepositoryInterface
{
    public function findOrFail(int $id): Budget
    {
        return Budget::query()->with('boq')->findOrFail($id);
    }

    public function create(array $data): Budget
    {
        return Budget::query()->create($data);
    }

    public function approve(Budget $budget, int $approvedBy): Budget
    {
        $budget->update(['approved_by' => $approvedBy, 'approved_at' => now()]);

        return $budget->fresh();
    }
}
