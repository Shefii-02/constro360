<?php

declare(strict_types=1);

namespace App\Modules\Company\Procurement\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Procurement\Models\GoodsReceiptNote;
use App\Modules\Company\Procurement\Models\MaterialRequest;
use App\Modules\Company\Procurement\Models\PurchaseRequisition;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Read-side endpoints for the Procurement screens: lists of material
 * requests / requisitions / GRNs, plus spend and delivery analytics.
 */
final class ProcurementReportController extends Controller
{
    public function materialRequests(Request $request): JsonResponse
    {
        $p = MaterialRequest::query()
            ->with(['material:id,name,unit', 'requestedBy:id,name'])
            ->when($request->query('project_id'), fn ($q, $v) => $q->where('project_id', $v))
            ->when($request->query('status'), fn ($q, $v) => $q->where('status', $v))
            ->latest('id')->paginate((int) $request->query('per_page', 20));

        return response()->json($p);
    }

    public function requisitions(Request $request): JsonResponse
    {
        $p = PurchaseRequisition::query()
            ->with(['materialRequest.material:id,name,unit', 'createdBy:id,name'])
            ->when($request->query('project_id'), fn ($q, $v) => $q->where('project_id', $v))
            ->when($request->query('status'), fn ($q, $v) => $q->where('status', $v))
            ->latest('id')->paginate((int) $request->query('per_page', 20));

        return response()->json($p);
    }

    public function grns(Request $request): JsonResponse
    {
        $p = GoodsReceiptNote::query()
            ->with(['purchaseOrder:id,po_number,vendor_id', 'purchaseOrder.vendor:id,name', 'receivedBy:id,name'])
            ->withSum('items as received_qty', 'received_qty')
            ->withSum('items as accepted_qty', 'accepted_qty')
            ->withSum('items as rejected_qty', 'rejected_qty')
            ->when($request->query('po_id'), fn ($q, $v) => $q->where('po_id', $v))
            ->latest('id')->paginate((int) $request->query('per_page', 20));

        return response()->json($p);
    }

    /** GET /analytics?from=&to= — spend by vendor, monthly trend, delivery performance. */
    public function analytics(Request $request): JsonResponse
    {
        $from = $request->query('from');
        $to = $request->query('to');
        $live = fn ($q) => $q->whereNull('po.deleted_at')->whereNotIn('po.status', ['draft', 'cancelled'])
            ->when($from, fn ($b) => $b->whereDate('po.created_at', '>=', $from))
            ->when($to, fn ($b) => $b->whereDate('po.created_at', '<=', $to));

        $byVendor = $live(DB::table('purchase_orders as po')
            ->join('vendors as v', 'v.id', '=', 'po.vendor_id'))
            ->groupBy('v.id', 'v.name')
            ->orderByDesc('spend')
            ->limit(10)
            ->get(['v.id', 'v.name', DB::raw('COUNT(po.id) as orders'), DB::raw('SUM(po.total_amount) as spend')]);

        $monthly = $live(DB::table('purchase_orders as po'))
            ->selectRaw("DATE_FORMAT(po.created_at, '%Y-%m') as month, COUNT(*) as orders, SUM(po.total_amount) as spend")
            ->groupBy('month')->orderBy('month')->get();

        // Delivery performance: fill rate, rejection rate and order→receipt lead time per vendor.
        $delivery = DB::table('grn_items as gi')
            ->join('goods_receipt_notes as g', 'g.id', '=', 'gi.grn_id')
            ->join('purchase_orders as po', 'po.id', '=', 'g.po_id')
            ->join('vendors as v', 'v.id', '=', 'po.vendor_id')
            ->whereNull('gi.deleted_at')->whereNull('g.deleted_at')
            ->when($from, fn ($b) => $b->whereDate('g.received_date', '>=', $from))
            ->when($to, fn ($b) => $b->whereDate('g.received_date', '<=', $to))
            ->groupBy('v.id', 'v.name')
            ->get([
                'v.id', 'v.name',
                DB::raw('COUNT(DISTINCT g.id) as receipts'),
                DB::raw('SUM(gi.received_qty) as received_qty'),
                DB::raw('SUM(gi.accepted_qty) as accepted_qty'),
                DB::raw('SUM(gi.rejected_qty) as rejected_qty'),
                DB::raw('AVG(DATEDIFF(g.received_date, DATE(po.created_at))) as avg_lead_days'),
            ])
            ->map(fn ($r) => [
                'id' => $r->id,
                'name' => $r->name,
                'receipts' => (int) $r->receipts,
                'received_qty' => (float) $r->received_qty,
                'accepted_qty' => (float) $r->accepted_qty,
                'rejected_qty' => (float) $r->rejected_qty,
                'acceptance_rate' => $r->received_qty > 0 ? round($r->accepted_qty / $r->received_qty * 100, 1) : null,
                'avg_lead_days' => $r->avg_lead_days !== null ? round((float) $r->avg_lead_days, 1) : null,
            ]);

        $open = DB::table('purchase_orders')->whereNull('deleted_at')->whereIn('status', ['sent', 'acknowledged', 'partially_received']);

        return response()->json(['data' => [
            'totals' => [
                'spend' => (float) $byVendor->sum('spend'),
                'open_orders' => (clone $open)->count(),
                'open_value' => (float) (clone $open)->sum('total_amount'),
                'pending_requests' => MaterialRequest::where('status', 'pending')->count(),
                'pending_requisitions' => PurchaseRequisition::whereIn('status', ['draft', 'pending_approval'])->count(),
            ],
            'spend_by_vendor' => $byVendor,
            'monthly_spend' => $monthly,
            'delivery_performance' => $delivery,
        ]]);
    }
}
