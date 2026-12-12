<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Estimation\DTOs\BudgetDTO;
use App\Modules\Company\Estimation\Http\Requests\StoreBudgetRequest;
use App\Modules\Company\Estimation\Http\Resources\BudgetResource;
use App\Modules\Company\Estimation\Models\Budget;
use App\Modules\Company\Estimation\Services\BudgetService;
use Illuminate\Http\JsonResponse;

final class BudgetController extends Controller
{
    public function __construct(private readonly BudgetService $service) {}

    public function store(StoreBudgetRequest $request): JsonResponse
    {
        $budget = $this->service->createFromBoq(BudgetDTO::fromArray($request->validated()));

        return (new BudgetResource($budget))->response()->setStatusCode(201);
    }

    public function show(Budget $budget): BudgetResource
    {
        return new BudgetResource($this->service->find($budget->id));
    }

    public function approve(Budget $budget, \Illuminate\Http\Request $request): BudgetResource
    {
        return new BudgetResource($this->service->approve($budget, $request->user()));
    }
}
