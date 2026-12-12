<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Repositories\Contracts;

use App\Modules\Company\Estimation\Models\Budget;

interface BudgetRepositoryInterface
{
    public function findOrFail(int $id): Budget;

    public function create(array $data): Budget;

    public function approve(Budget $budget, int $approvedBy): Budget;
}
