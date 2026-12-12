<?php

declare(strict_types=1);

namespace App\Modules\Company\Finance\Services;

use App\Models\User;
use App\Modules\Company\Finance\DTOs\ExpenseDTO;
use App\Modules\Company\Finance\Models\Expense;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class ExpenseService
{
    public function __construct(private readonly PettyCashService $pettyCash) {}

    public function list(array $filters): LengthAwarePaginator
    {
        return Expense::query()
            ->with(['project:id,name,project_code', 'costCenter:id,code,name', 'submittedBy:id,name'])
            ->when($filters['project_id'] ?? null, fn ($q, $id) => $q->where('project_id', $id))
            ->when($filters['status'] ?? null, fn ($q, $s) => $q->where('status', $s))
            ->when($filters['category'] ?? null, fn ($q, $c) => $q->where('category', $c))
            ->when($filters['from'] ?? null, fn ($q, $d) => $q->whereDate('expense_date', '>=', $d))
            ->when($filters['to'] ?? null, fn ($q, $d) => $q->whereDate('expense_date', '<=', $d))
            ->latest('expense_date')->latest('id')
            ->paginate((int) ($filters['per_page'] ?? 25));
    }

    public function submit(ExpenseDTO $dto, User $actor): Expense
    {
        if ($dto->paymentMode === 'petty_cash') {
            $balance = $this->pettyCash->balance($dto->projectId);
            if ($dto->amount > $balance) {
                throw ValidationException::withMessages([
                    'amount' => sprintf('Petty cash balance is only %.2f for this project.', $balance),
                ]);
            }
        }

        return Expense::query()->create([
            ...$dto->toArray(),
            'submitted_by' => $actor->id,
        ]);
    }

    /**
     * Approval also draws petty-cash-paid expenses from the project's
     * petty cash ledger, so the cash balance always matches approvals.
     */
    public function approve(Expense $expense, User $approver): Expense
    {
        if ($expense->status !== 'pending') {
            throw ValidationException::withMessages(['status' => 'Only a pending expense can be approved.']);
        }

        return DB::transaction(function () use ($expense, $approver) {
            if ($expense->payment_mode === 'petty_cash') {
                $this->pettyCash->record([
                    'project_id' => $expense->project_id,
                    'type' => 'expense',
                    'category' => $expense->category,
                    'amount' => (float) $expense->amount,
                    'purpose' => $expense->description ?? "Expense #{$expense->id}",
                    'date' => $expense->expense_date->toDateString(),
                    'expense_id' => $expense->id,
                ], $approver);
            }
            $expense->update(['status' => 'approved']);
            $expense->approvals()->create([
                'approver_id' => $approver->id,
                'status' => 'approved',
                'approved_at' => now(),
            ]);

            return $expense->fresh();
        });
    }

    public function reject(Expense $expense, User $approver, ?string $reason = null): Expense
    {
        if ($expense->status !== 'pending') {
            throw ValidationException::withMessages(['status' => 'Only a pending expense can be rejected.']);
        }
        $expense->update(['status' => 'rejected', 'rejection_reason' => $reason]);
        $expense->approvals()->create([
            'approver_id' => $approver->id,
            'status' => 'rejected',
            'approved_at' => now(),
        ]);

        return $expense->fresh();
    }
}
