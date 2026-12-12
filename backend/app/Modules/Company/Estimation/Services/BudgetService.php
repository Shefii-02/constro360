<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Services;

use App\Models\User;
use App\Modules\Company\Estimation\DTOs\BudgetDTO;
use App\Modules\Company\Estimation\Models\Budget;
use App\Modules\Company\Estimation\Repositories\Contracts\BoqRepositoryInterface;
use App\Modules\Company\Estimation\Repositories\Contracts\BudgetRepositoryInterface;
use App\Modules\Company\Shared\Services\FeatureAccessService;
use Illuminate\Validation\ValidationException;

final class BudgetService
{
    public function __construct(
        private readonly BudgetRepositoryInterface $budgets,
        private readonly BoqRepositoryInterface $boqs,
        private readonly FeatureAccessService $access,
    ) {}

    public function createFromBoq(BudgetDTO $dto): Budget
    {
        $boq = $this->boqs->findOrFail($dto->boqId);

        if ($boq->status !== 'approved') {
            throw ValidationException::withMessages(['boq_id' => 'Budget can only be created from an approved BOQ.']);
        }

        return $this->budgets->create([
            'project_id' => $dto->projectId ?? $boq->project_id,
            'boq_id' => $boq->id,
            'total_budget' => $boq->totalAmount(),
        ]);
    }

    public function approve(Budget $budget, User $actor): Budget
    {
        if (! $this->access->userHasPermission($actor, 'ESTIMATION.BUDGET_PREPARATION.approve')) {
            throw ValidationException::withMessages(['approver' => 'You do not have permission to approve budgets.']);
        }

        if ($budget->approved_at !== null) {
            throw ValidationException::withMessages(['status' => 'This budget is already approved.']);
        }

        return $this->budgets->approve($budget, $actor->id);
    }

    public function find(int $id): Budget
    {
        return $this->budgets->findOrFail($id);
    }
}
