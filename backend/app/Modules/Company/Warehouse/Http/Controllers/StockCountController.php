<?php

declare(strict_types=1);

namespace App\Modules\Company\Warehouse\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Warehouse\Http\Resources\WarehouseResource;
use App\Modules\Company\Warehouse\Models\StockCount;
use App\Modules\Company\Warehouse\Services\StockCountService;
use App\Modules\Company\Warehouse\Services\WarehouseReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Stock verification / reconciliation and warehouse reports.
 */
final class StockCountController extends Controller
{
    public function __construct(
        private readonly StockCountService $counts,
        private readonly WarehouseReportService $reports,
    ) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        return WarehouseResource::collection(
            StockCount::query()->with(['warehouse:id,code,name', 'counter:id,name'])->withCount('items')
                ->when($request->query('warehouse_id'), fn ($q, $w) => $q->where('warehouse_id', $w))
                ->latest('count_date')->paginate(30)
        );
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'warehouse_id' => ['required', 'integer', 'exists:warehouses,id'],
            'count_date' => ['required', 'date'],
            'remarks' => ['nullable', 'string', 'max:2000'],
        ]);

        $count = $this->counts->start((int) $data['warehouse_id'], $data['count_date'], $request->user(), $data['remarks'] ?? null);

        return (new WarehouseResource($count))->response()->setStatusCode(201);
    }

    public function show(StockCount $count): WarehouseResource
    {
        return new WarehouseResource($count->load(['items.material:id,code,name,unit', 'warehouse:id,code,name', 'counter:id,name']));
    }

    public function record(Request $request, StockCount $count): WarehouseResource
    {
        $data = $request->validate(['counted' => ['required', 'array'], 'counted.*' => ['numeric', 'min:0']]);

        return new WarehouseResource($this->counts->record($count, $data['counted']));
    }

    public function post(Request $request, StockCount $count): WarehouseResource
    {
        return new WarehouseResource($this->counts->post($count, $request->user()));
    }

    public function kpis(Request $request): JsonResponse
    {
        return response()->json(['data' => $this->reports->kpis($request->integer('warehouse_id') ?: null)]);
    }

    public function reorderAlerts(): JsonResponse
    {
        return response()->json(['data' => $this->reports->reorderAlerts()]);
    }

    public function aging(Request $request): JsonResponse
    {
        return response()->json(['data' => $this->reports->aging($request->integer('warehouse_id') ?: null)]);
    }
}
