<?php

declare(strict_types=1);

namespace App\Modules\Company\Warehouse\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Warehouse\Http\Resources\WarehouseResource;
use App\Modules\Company\Warehouse\Models\Warehouse;
use App\Modules\Company\Warehouse\Models\WarehouseBin;
use App\Modules\Company\Warehouse\Models\WarehouseMovement;
use App\Modules\Company\Warehouse\Models\WarehouseStock;
use App\Modules\Company\Warehouse\Services\StockLedgerService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Warehouse structure (warehouses, hierarchy, bins) and stock visibility.
 */
final class WarehouseController extends Controller
{
    public function __construct(private readonly StockLedgerService $ledger) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        return WarehouseResource::collection(
            Warehouse::query()
                ->with(['parent:id,code,name', 'project:id,name', 'manager:id,name'])
                ->withCount('bins')
                ->when($request->query('type'), fn ($q, $t) => $q->where('type', $t))
                ->when($request->has('active'), fn ($q) => $q->where('is_active', $request->boolean('active')))
                ->orderByRaw("FIELD(type, 'central', 'regional', 'site', 'transit')")->orderBy('name')
                ->get()
        );
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);

        return (new WarehouseResource(Warehouse::query()->create($data)))->response()->setStatusCode(201);
    }

    public function show(Warehouse $warehouse): WarehouseResource
    {
        return new WarehouseResource($warehouse->load(['parent:id,code,name', 'children:id,parent_id,code,name,type', 'project:id,name', 'manager:id,name', 'bins']));
    }

    public function update(Request $request, Warehouse $warehouse): WarehouseResource
    {
        $data = $this->validated($request, $warehouse);
        if (($data['parent_id'] ?? null) && $this->wouldCycle($warehouse, (int) $data['parent_id'])) {
            throw ValidationException::withMessages(['parent_id' => 'A warehouse cannot sit under itself or its own child.']);
        }
        $warehouse->update($data);

        return new WarehouseResource($warehouse);
    }

    public function destroy(Warehouse $warehouse): JsonResponse
    {
        if (Warehouse::where('parent_id', $warehouse->id)->exists()) {
            return response()->json(['message' => 'This warehouse has child warehouses. Move or delete them first.'], 422);
        }
        if (WarehouseStock::where('warehouse_id', $warehouse->id)->where('quantity', '>', 0)->exists()) {
            return response()->json(['message' => 'This warehouse still holds stock. Transfer it out before deleting.'], 422);
        }

        $warehouse->delete();

        return response()->json(null, 204);
    }

    public function storeBin(Request $request, Warehouse $warehouse): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:30', Rule::unique('warehouse_bins')->where('warehouse_id', $warehouse->id)],
            'zone' => ['nullable', 'string', 'max:50'],
            'rack' => ['nullable', 'string', 'max:50'],
            'capacity' => ['nullable', 'numeric', 'min:0'],
        ]);

        return (new WarehouseResource($warehouse->bins()->create($data)))->response()->setStatusCode(201);
    }

    public function updateBin(Request $request, WarehouseBin $bin): WarehouseResource
    {
        $bin->update($request->validate([
            'zone' => ['nullable', 'string', 'max:50'],
            'rack' => ['nullable', 'string', 'max:50'],
            'capacity' => ['nullable', 'numeric', 'min:0'],
            'is_active' => ['sometimes', 'boolean'],
        ]));

        return new WarehouseResource($bin);
    }

    /**
     * Stock by material for one warehouse (or all), with reserved and available quantities.
     */
    public function stock(Request $request): JsonResponse
    {
        $warehouseId = $request->integer('warehouse_id') ?: null;
        $rows = WarehouseStock::query()
            ->with(['material:id,code,name,unit,reorder_level', 'warehouse:id,code,name,type', 'bin:id,code'])
            ->when($warehouseId, fn ($q) => $q->where('warehouse_id', $warehouseId))
            ->when($request->query('material_id'), fn ($q, $m) => $q->where('material_id', $m))
            ->when($request->query('search'), fn ($q, $s) => $q->whereHas('material', fn ($m) => $m
                ->where('name', 'like', "%{$s}%")->orWhere('code', 'like', "%{$s}%")))
            ->where('quantity', '>', 0)
            ->orderBy('warehouse_id')->orderBy('material_id')
            ->get();

        $data = $rows->groupBy(fn ($r) => $r->warehouse_id.'-'.$r->material_id)->map(function ($group) {
            $first = $group->first();
            $onHand = round($group->sum('quantity'), 3);
            $reserved = $this->ledger->reserved($first->warehouse_id, $first->material_id);
            $value = $group->sum(fn ($r) => $r->quantity * $r->avg_unit_cost);

            return [
                'warehouse' => $first->warehouse,
                'material' => $first->material,
                'on_hand' => $onHand,
                'reserved' => $reserved,
                'available' => round($onHand - $reserved, 3),
                'avg_unit_cost' => $onHand > 0 ? round($value / $onHand, 2) : 0,
                'value' => round($value, 2),
                'bins' => $group->map(fn ($r) => ['bin_id' => $r->bin_id, 'bin' => $r->bin?->code, 'quantity' => $r->quantity])->values(),
                'last_movement_at' => $group->max('last_movement_at')?->toIso8601String(),
            ];
        })->values();

        return response()->json(['data' => $data]);
    }

    public function movements(Request $request): AnonymousResourceCollection
    {
        return WarehouseResource::collection(
            WarehouseMovement::query()
                ->with(['material:id,code,name,unit', 'warehouse:id,code,name', 'bin:id,code', 'mover:id,name'])
                ->when($request->query('warehouse_id'), fn ($q, $w) => $q->where('warehouse_id', $w))
                ->when($request->query('material_id'), fn ($q, $m) => $q->where('material_id', $m))
                ->when($request->query('type'), fn ($q, $t) => $q->where('type', $t))
                ->when($request->query('from'), fn ($q, $d) => $q->whereDate('moved_at', '>=', $d))
                ->when($request->query('to'), fn ($q, $d) => $q->whereDate('moved_at', '<=', $d))
                ->latest('moved_at')->latest('id')
                ->paginate(min(100, $request->integer('per_page', 30)))
        );
    }

    private function validated(Request $request, ?Warehouse $warehouse = null): array
    {
        $req = $warehouse ? 'sometimes' : 'required';

        return $request->validate([
            'code' => [$req, 'string', 'max:30', Rule::unique('warehouses')->ignore($warehouse?->id)],
            'name' => [$req, 'string', 'max:150'],
            'type' => [$req, 'in:central,regional,site,transit'],
            'parent_id' => ['nullable', 'integer', 'exists:warehouses,id'],
            'project_id' => ['nullable', 'integer', 'exists:projects,id', 'required_if:type,site'],
            'address' => ['nullable', 'string', 'max:500'],
            'manager_id' => ['nullable', 'integer', 'exists:users,id'],
            'area_sqft' => ['nullable', 'numeric', 'min:0'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
    }

    private function wouldCycle(Warehouse $warehouse, int $parentId): bool
    {
        for ($id = $parentId, $guard = 0; $id && $guard < 50; $guard++) {
            if ($id === $warehouse->id) {
                return true;
            }
            $id = (int) Warehouse::query()->whereKey($id)->value('parent_id');
        }

        return false;
    }
}
