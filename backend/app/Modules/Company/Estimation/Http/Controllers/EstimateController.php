<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\CRM\Models\Estimate;
use App\Modules\Company\Estimation\Http\Resources\BoqResource;
use App\Modules\Company\Estimation\Models\Boq;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Estimates as the Estimation screens use them (/api/company/estimation/estimates...). They read and
 * write the same `estimates` table as the CRM endpoints, just in the shape these pages expect.
 */
final class EstimateController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $f = $request->validate([
            'boq_id' => ['nullable', 'integer'],
            'opportunity_id' => ['nullable', 'integer'],
            'status' => ['nullable', 'in:draft,approved,cancelled'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $p = Estimate::query()->with('boq:id,boq_code,title,lead_id')
            ->when($f['boq_id'] ?? null, fn ($q, $v) => $q->where('boq_id', $v))
            ->when($f['opportunity_id'] ?? null, fn ($q, $v) => $q->whereHas('boq', fn ($b) => $b->where('lead_id', $v)))
            ->when($f['status'] ?? null, fn ($q, $v) => $q->where('status', $v))
            ->latest('id')->paginate((int) ($f['per_page'] ?? 25));

        return response()->json([
            'data' => $p->getCollection()->map(fn ($e) => $this->format($e))->values(),
            'meta' => ['current_page' => $p->currentPage(), 'last_page' => $p->lastPage(), 'per_page' => $p->perPage(), 'total' => $p->total()],
        ]);
    }

    public function show(Estimate $estimate): JsonResponse
    {
        return response()->json(['data' => $this->format($estimate->load(['boq:id,boq_code,title,lead_id', 'items']), true)]);
    }

    public function store(Request $request): JsonResponse
    {
        $d = $this->validated($request);
        $boq = Boq::query()->findOrFail($request->integer('boq_id'));

        $estimate = DB::transaction(function () use ($d, $boq, $request) {
            $version = (int) Estimate::withTrashed()->where('boq_id', $boq->id)->max('version') + 1;
            $number = 'EST-'.str_pad((string) ((int) Estimate::withTrashed()->max('id') + 1), 5, '0', STR_PAD_LEFT);

            return Estimate::create($d + ['boq_id' => $boq->id, 'version' => $version, 'estimate_number' => $number, 'status' => 'draft', 'created_by' => $request->user()->id]);
        });

        return response()->json(['data' => $this->format($estimate->load('boq:id,boq_code,title,lead_id'))], 201);
    }

    public function update(Request $request, Estimate $estimate): JsonResponse
    {
        $this->assertDraft($estimate);
        $estimate->update($this->validated($request, true));

        return response()->json(['data' => $this->format($estimate->fresh('boq:id,boq_code,title,lead_id'))]);
    }

    public function destroy(Estimate $estimate): JsonResponse
    {
        $this->assertDraft($estimate);
        $estimate->delete();

        return response()->json(null, 204);
    }

    public function approve(Estimate $estimate): JsonResponse
    {
        $this->assertDraft($estimate);
        if ((float) $estimate->selling_price <= 0 && (float) $estimate->total_cost <= 0) {
            throw ValidationException::withMessages(['status' => 'Add costs to this estimate before approving it.']);
        }
        $estimate->update(['status' => 'approved']);

        return response()->json(['data' => $this->format($estimate->fresh('boq:id,boq_code,title,lead_id'))]);
    }

    /** Where the money goes: each cost head as a share of the selling price. */
    public function analytics(Estimate $estimate): JsonResponse
    {
        $m = (float) $estimate->material_cost; $l = (float) $estimate->labour_cost; $e = (float) $estimate->equipment_cost;
        $s = (float) $estimate->subcontractor_cost; $o = (float) $estimate->other_cost;
        $direct = $m + $l + $e + $s + $o;
        $total = (float) $estimate->selling_price ?: (float) $estimate->total_cost;
        $pct = fn (float $v) => $total > 0 ? round($v / $total * 100, 1) : 0.0;

        return response()->json(['data' => [
            'direct_cost' => round($direct, 2), 'material_cost' => $m, 'labour_cost' => $l, 'equipment_cost' => $e + $s, 'other_cost' => $o,
            'overhead' => (float) $estimate->overhead_amount, 'contingency' => (float) $estimate->contingency_amount, 'profit' => (float) $estimate->profit_amount,
            'discount' => 0.0, 'tax' => 0.0, 'total' => round($total, 2),
            'profit_percent' => $pct((float) $estimate->profit_amount), 'material_percent' => $pct($m), 'labour_percent' => $pct($l),
            'equipment_percent' => $pct($e + $s), 'overhead_percent' => $pct((float) $estimate->overhead_amount),
        ]]);
    }

    public function dashboard(): JsonResponse
    {
        $boqs = Boq::query();
        $est = Estimate::query();
        $boqValue = (float) DB::table('boq_items as i')->join('boqs as b', 'b.id', '=', 'i.boq_id')->whereNull('b.deleted_at')->whereNull('i.deleted_at')->sum('i.amount');

        return response()->json(['data' => [
            'summary' => [
                'total_boqs' => (clone $boqs)->count(),
                'approved_boqs' => (clone $boqs)->where('status', 'approved')->count(),
                'total_estimates' => (clone $est)->count(),
                'approved_estimates' => (clone $est)->where('status', 'approved')->count(),
                'total_boq_value' => round($boqValue, 2),
                'total_estimate_value' => round((float) (clone $est)->sum('selling_price'), 2),
                'approved_estimate_value' => round((float) (clone $est)->where('status', 'approved')->sum('selling_price'), 2),
            ],
            'recent_boqs' => BoqResource::collection(Boq::query()->with(['items', 'creator', 'project.client:id,name', 'lead:id,name,lead_code'])->latest('id')->limit(5)->get()),
        ]]);
    }

    private function assertDraft(Estimate $e): void
    {
        if ($e->status !== 'draft') {
            throw ValidationException::withMessages(['status' => "This estimate is {$e->status} and can no longer be changed. Create a new version instead."]);
        }
    }

    /** Accepts both the CRM field names and the names the Estimation screens send. */
    private function validated(Request $request, bool $partial = false): array
    {
        $req = $partial ? 'sometimes' : 'nullable';
        $d = $request->validate([
            'boq_id' => [$partial ? 'sometimes' : 'required', 'integer', 'exists:boqs,id'],
            'material_cost' => [$req, 'nullable', 'numeric', 'min:0'],
            'labour_cost' => [$req, 'nullable', 'numeric', 'min:0'],
            'equipment_cost' => [$req, 'nullable', 'numeric', 'min:0'],
            'subcontractor_cost' => [$req, 'nullable', 'numeric', 'min:0'],
            'other_cost' => [$req, 'nullable', 'numeric', 'min:0'],
            'overhead_amount' => [$req, 'nullable', 'numeric', 'min:0'],
            'overhead' => [$req, 'nullable', 'numeric', 'min:0'],
            'contingency_amount' => [$req, 'nullable', 'numeric', 'min:0'],
            'profit_amount' => [$req, 'nullable', 'numeric', 'min:0'],
            'profit' => [$req, 'nullable', 'numeric', 'min:0'],
            'total_cost' => [$req, 'nullable', 'numeric', 'min:0'],
            'selling_price' => [$req, 'nullable', 'numeric', 'min:0'],
            'total_amount' => [$req, 'nullable', 'numeric', 'min:0'],
            'notes' => [$req, 'nullable', 'string', 'max:2000'],
        ]);
        foreach (['overhead' => 'overhead_amount', 'profit' => 'profit_amount', 'total_amount' => 'selling_price'] as $from => $to) {
            if (array_key_exists($from, $d)) {
                $d[$to] ??= $d[$from];
                unset($d[$from]);
            }
        }
        unset($d['boq_id']);

        // Totals the client didn't send are worked out so the estimate always adds up.
        $direct = (float) ($d['material_cost'] ?? 0) + (float) ($d['labour_cost'] ?? 0) + (float) ($d['equipment_cost'] ?? 0) + (float) ($d['subcontractor_cost'] ?? 0) + (float) ($d['other_cost'] ?? 0);
        if (! $partial) {
            $d['total_cost'] ??= round($direct + (float) ($d['overhead_amount'] ?? 0) + (float) ($d['contingency_amount'] ?? 0), 2);
            $d['selling_price'] ??= round((float) $d['total_cost'] + (float) ($d['profit_amount'] ?? 0), 2);
        }

        return $d;
    }

    private function format(Estimate $e, bool $withItems = false): array
    {
        $out = [
            'id' => $e->id,
            'boq_id' => $e->boq_id,
            'boq_code' => $e->boq?->boq_code,
            'boq_title' => $e->boq?->title ?: $e->boq?->boq_code,
            'opportunity_id' => $e->boq?->lead_id,
            'estimate_number' => $e->estimate_number,
            'revision' => $e->version,
            'estimate_date' => $e->created_at?->toDateString(),
            'status' => $e->status,
            'material_cost' => (float) $e->material_cost, 'labour_cost' => (float) $e->labour_cost, 'equipment_cost' => (float) $e->equipment_cost,
            'subcontractor_cost' => (float) $e->subcontractor_cost, 'other_cost' => (float) $e->other_cost,
            'overhead_amount' => (float) $e->overhead_amount, 'overhead' => (float) $e->overhead_amount,
            'contingency_amount' => (float) $e->contingency_amount,
            'profit_amount' => (float) $e->profit_amount, 'profit' => (float) $e->profit_amount,
            'discount_amount' => 0.0, 'tax_amount' => 0.0,
            'subtotal' => (float) $e->total_cost,
            'total_amount' => (float) ($e->selling_price ?: $e->total_cost),
            'notes' => $e->notes,
            'created_by' => $e->created_by,
            'created_at' => $e->created_at?->toIso8601String(),
        ];
        if ($withItems) {
            $out['items'] = $e->items;
        }

        return $out;
    }
}
