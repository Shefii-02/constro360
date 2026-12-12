<?php

declare(strict_types=1);

namespace App\Modules\Company\Finance\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Finance\Models\BudgetLine;
use App\Modules\Company\Finance\Models\CostCenter;
use App\Modules\Company\Finance\Models\PettyCash;
use App\Modules\Company\Finance\Services\BudgetService;
use App\Modules\Company\Finance\Services\FinancialReportService;
use App\Modules\Company\Finance\Services\PettyCashService;
use App\Modules\Company\ProjectExecution\Models\Project;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Budgets, cost centers, petty cash and financial reports.
 */
final class FinanceController extends Controller
{
    public function __construct(
        private readonly BudgetService $budgets,
        private readonly PettyCashService $pettyCash,
        private readonly FinancialReportService $reports,
    ) {}

    // ---------------------------------------------------------------- cost centers

    public function costCenters(Request $request): JsonResponse
    {
        $data = $request->validate(['project_id' => ['required', 'integer', 'exists:projects,id']]);

        return response()->json(['data' => CostCenter::query()->where('project_id', $data['project_id'])->orderBy('code')->get()]);
    }

    public function storeCostCenter(Request $request): JsonResponse
    {
        $data = $request->validate([
            'project_id' => ['required', 'integer', 'exists:projects,id'],
            'code' => ['required', 'string', 'max:30', Rule::unique('cost_centers')->where('project_id', $request->input('project_id'))],
            'name' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string', 'max:500'],
        ]);

        return response()->json(['data' => CostCenter::query()->create($data)], 201);
    }

    // ---------------------------------------------------------------- budgets

    public function budget(Project $project): JsonResponse
    {
        return response()->json(['data' => [
            'lines' => BudgetLine::query()->with('costCenter:id,code,name')->where('project_id', $project->id)->orderBy('category')->get(),
            'summary' => $this->budgets->budgetVsActual($project),
        ]]);
    }

    public function saveBudget(Request $request, Project $project): JsonResponse
    {
        $data = $request->validate([
            'lines' => ['required', 'array', 'min:1'],
            'lines.*.category' => ['required', Rule::in(BudgetLine::CATEGORIES)],
            'lines.*.cost_center_id' => ['nullable', 'integer', Rule::exists('cost_centers', 'id')->where('project_id', $project->id)],
            'lines.*.amount' => ['required', 'numeric', 'min:0'],
            'lines.*.notes' => ['nullable', 'string', 'max:500'],
        ]);
        $this->budgets->upsertLines($project->id, $data['lines']);

        return $this->budget($project);
    }

    // ---------------------------------------------------------------- petty cash

    public function pettyCash(Request $request): JsonResponse
    {
        $data = $request->validate(['project_id' => ['required', 'integer', 'exists:projects,id']]);
        $entries = PettyCash::query()->with('handler:id,name')->where('project_id', $data['project_id'])
            ->latest('date')->latest('id')->paginate(30);

        return response()->json([
            'balance' => $this->pettyCash->balance((int) $data['project_id']),
            'data' => $entries->items(),
            'meta' => ['current_page' => $entries->currentPage(), 'last_page' => $entries->lastPage(), 'total' => $entries->total()],
        ]);
    }

    public function storePettyCash(Request $request): JsonResponse
    {
        $data = $request->validate([
            'project_id' => ['required', 'integer', 'exists:projects,id'],
            'type' => ['required', 'in:fund,expense,return'],
            'amount' => ['required', 'numeric', 'gt:0'],
            'category' => ['nullable', 'required_if:type,expense', Rule::in(BudgetLine::CATEGORIES)],
            'purpose' => ['required', 'string', 'max:255'],
            'date' => ['required', 'date', 'before_or_equal:today'],
        ]);

        $entry = $this->pettyCash->record($data, $request->user());

        return response()->json(['data' => $entry, 'balance' => $this->pettyCash->balance($entry->project_id)], 201);
    }

    // ---------------------------------------------------------------- reports

    public function profitAndLoss(Request $request): JsonResponse
    {
        [$projectId, $from, $to] = $this->period($request);

        return response()->json(['data' => $this->reports->profitAndLoss($projectId, $from, $to)]);
    }

    public function cashFlow(Request $request): JsonResponse
    {
        [$projectId, $from, $to] = $this->period($request, monthsBack: 5);

        return response()->json(['data' => $this->reports->cashFlow($projectId, $from, $to)]);
    }

    public function receivables(Request $request): JsonResponse
    {
        return response()->json(['data' => $this->reports->receivables($request->integer('project_id') ?: null)]);
    }

    public function payables(Request $request): JsonResponse
    {
        return response()->json(['data' => $this->reports->payables($request->integer('project_id') ?: null)]);
    }

    public function profitability(): JsonResponse
    {
        return response()->json(['data' => $this->reports->projectProfitability()]);
    }

    /** @return array{0:?int,1:string,2:string} defaults to the current financial year (Apr–Mar) */
    private function period(Request $request, ?int $monthsBack = null): array
    {
        $data = $request->validate([
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
        ]);
        $now = now();
        $fyStart = $now->month >= 4 ? $now->copy()->month(4)->startOfMonth() : $now->copy()->subYear()->month(4)->startOfMonth();
        $defaultFrom = $monthsBack !== null ? $now->copy()->subMonths($monthsBack)->startOfMonth() : $fyStart;

        return [
            isset($data['project_id']) ? (int) $data['project_id'] : null,
            $data['from'] ?? $defaultFrom->toDateString(),
            $data['to'] ?? $now->toDateString(),
        ];
    }
}
