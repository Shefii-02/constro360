<?php

declare(strict_types=1);

namespace App\Modules\Company\Contractor\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Contractor\Models\Contractor;
use App\Modules\Company\Contractor\Models\ContractorEvaluation;
use App\Modules\Company\Contractor\Models\RunningBill;
use App\Modules\Company\Contractor\Models\WorkOrder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** Read-side endpoints (lists, payment ledger) plus bill rejection for the Contractor screens. */
final class ContractorReportController extends Controller
{
    public function workOrders(Request $request): JsonResponse
    {
        $p = WorkOrder::query()
            ->with('contractor:id,name,trade_type')
            ->withSum(['runningBills as billed_amount' => fn ($q) => $q->whereIn('status', ['approved', 'paid'])], 'amount_approved')
            ->withSum(['runningBills as paid_amount' => fn ($q) => $q->where('status', 'paid')], 'amount_approved')
            ->when($request->query('project_id'), fn ($q, $v) => $q->where('project_id', $v))
            ->when($request->query('contractor_id'), fn ($q, $v) => $q->where('contractor_id', $v))
            ->when($request->query('status'), fn ($q, $v) => $q->where('status', $v))
            ->latest('id')->paginate((int) $request->query('per_page', 20));

        $p->getCollection()->transform(function (WorkOrder $w) {
            $w->setAttribute('project_name', DB::table('projects')->where('id', $w->project_id)->value('name'));
            $w->setAttribute('billed_amount', (float) $w->billed_amount);
            $w->setAttribute('paid_amount', (float) $w->paid_amount);
            $w->setAttribute('remaining_value', round((float) $w->value - (float) $w->billed_amount, 2));

            return $w;
        });

        return response()->json($p);
    }

    public function runningBills(Request $request): JsonResponse
    {
        $p = RunningBill::query()
            ->with('workOrder:id,contractor_id,project_id,value', 'workOrder.contractor:id,name')
            ->when($request->query('work_order_id'), fn ($q, $v) => $q->where('work_order_id', $v))
            ->when($request->query('status'), fn ($q, $v) => $q->where('status', $v))
            ->when($request->query('contractor_id'), fn ($q, $v) => $q->whereHas('workOrder', fn ($w) => $w->where('contractor_id', $v)))
            ->latest('id')->paginate((int) $request->query('per_page', 20));

        return response()->json($p);
    }

    public function reject(RunningBill $runningBill): JsonResponse
    {
        if ($runningBill->status !== 'submitted') {
            throw ValidationException::withMessages(['status' => 'Only a submitted bill can be rejected.']);
        }
        $runningBill->update(['status' => 'rejected']);

        return response()->json($runningBill->fresh());
    }

    /** Per-contractor payment ledger: contracted, billed, paid, outstanding. */
    public function ledger(Request $request): JsonResponse
    {
        $rows = Contractor::query()
            ->when($request->query('status'), fn ($q, $v) => $q->where('status', $v))
            ->orderBy('name')->get()
            ->map(function (Contractor $c) {
                $wo = $c->workOrders();
                $bills = RunningBill::query()->whereIn('work_order_id', (clone $wo)->select('id'));
                $billed = (float) (clone $bills)->whereIn('status', ['approved', 'paid'])->sum('amount_approved');
                $paid = (float) (clone $bills)->where('status', 'paid')->sum('amount_approved');

                return [
                    'id' => $c->id,
                    'name' => $c->name,
                    'trade_type' => $c->trade_type,
                    'active_work_orders' => (clone $wo)->where('status', 'active')->count(),
                    'contracted' => (float) (clone $wo)->whereIn('status', ['active', 'completed'])->sum('value'),
                    'billed' => $billed,
                    'paid' => $paid,
                    'outstanding' => round($billed - $paid, 2),
                    'pending_bills' => (clone $bills)->where('status', 'submitted')->count(),
                    'average_rating' => $c->averageRating() !== null ? round((float) $c->averageRating(), 2) : null,
                ];
            });

        return response()->json(['data' => $rows, 'totals' => [
            'contracted' => $rows->sum('contracted'), 'billed' => $rows->sum('billed'),
            'paid' => $rows->sum('paid'), 'outstanding' => $rows->sum('outstanding'),
        ]]);
    }

    public function evaluations(Contractor $contractor): JsonResponse
    {
        return response()->json(['data' => ContractorEvaluation::query()
            ->where('contractor_id', $contractor->id)
            ->latest('id')->get(['id', 'project_id', 'rating', 'remarks', 'evaluated_by', 'evaluated_at'])]);
    }
}
