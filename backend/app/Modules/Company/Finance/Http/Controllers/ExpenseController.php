<?php

declare(strict_types=1);

namespace App\Modules\Company\Finance\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\ApprovalWorkflow\Support\ApprovalGate;
use App\Modules\Company\Finance\DTOs\ExpenseDTO;
use App\Modules\Company\Finance\Http\Requests\StoreExpenseRequest;
use App\Modules\Company\Finance\Http\Resources\ExpenseResource;
use App\Modules\Company\Finance\Models\Expense;
use App\Modules\Company\Finance\Services\ExpenseService;
use Illuminate\Http\JsonResponse;

final class ExpenseController extends Controller
{
    public function __construct(
        private readonly ExpenseService $service,
        private readonly ApprovalGate $approvals,
    ) {}

    public function store(StoreExpenseRequest $request): JsonResponse
    {
        $expense = $this->service->submit(ExpenseDTO::fromArray($request->validated()), $request->user());
        $this->approvals->submitIfConfigured($request->user(), 'expense', $expense->id, $expense->description);
        $expense->setAttribute('approval', $this->approvals->summaries('expense', [$expense->id])[$expense->id] ?? null);

        return (new ExpenseResource($expense))->response()->setStatusCode(201);
    }

    public function approve(Expense $expense, \Illuminate\Http\Request $request): ExpenseResource
    {
        $this->approvals->guard('expense', $expense->id);

        return new ExpenseResource($this->service->approve($expense, $request->user()));
    }

    public function reject(Expense $expense, \Illuminate\Http\Request $request): ExpenseResource
    {
        $this->approvals->guard('expense', $expense->id);
        $reason = $request->validate(['reason' => ['nullable', 'string', 'max:500']])['reason'] ?? null;

        return new ExpenseResource($this->service->reject($expense, $request->user(), $reason));
    }

    public function index(\Illuminate\Http\Request $request): \Illuminate\Http\Resources\Json\AnonymousResourceCollection
    {
        $page = $this->service->list($request->only(['project_id', 'status', 'category', 'from', 'to', 'per_page']));
        $approval = $this->approvals->summaries('expense', $page->getCollection()->pluck('id')->all());
        $page->getCollection()->each(fn ($e) => $e->setAttribute('approval', $approval[$e->id] ?? null));

        return ExpenseResource::collection($page);
    }
}
