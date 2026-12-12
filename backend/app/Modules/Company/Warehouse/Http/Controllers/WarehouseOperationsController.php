<?php

declare(strict_types=1);

namespace App\Modules\Company\Warehouse\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Warehouse\Http\Resources\WarehouseResource;
use App\Modules\Company\Warehouse\Models\StockReservation;
use App\Modules\Company\Warehouse\Services\WarehouseOperationsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Goods receiving, goods dispatch, adjustments and reservations.
 */
final class WarehouseOperationsController extends Controller
{
    public function __construct(private readonly WarehouseOperationsService $ops) {}

    public function receive(Request $request): JsonResponse
    {
        $data = $request->validate([
            'warehouse_id' => ['required', 'integer', 'exists:warehouses,id'],
            'reference_type' => ['nullable', 'string', 'max:50'],
            'reference_id' => ['nullable', 'integer'],
            'remarks' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.material_id' => ['required', 'integer', 'exists:material_master,id'],
            'items.*.quantity' => ['required', 'numeric', 'gt:0'],
            'items.*.unit_cost' => ['nullable', 'numeric', 'min:0'],
            'items.*.bin_id' => ['nullable', 'integer', 'exists:warehouse_bins,id'],
        ]);

        $moves = $this->ops->receive(
            (int) $data['warehouse_id'], $data['items'], $request->user(),
            $data['reference_type'] ?? null, $data['reference_id'] ?? null, $data['remarks'] ?? null,
        );

        return WarehouseResource::collection($moves)->response()->setStatusCode(201);
    }

    public function dispatch(Request $request): JsonResponse
    {
        $data = $request->validate([
            'warehouse_id' => ['required', 'integer', 'exists:warehouses,id'],
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
            'remarks' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.material_id' => ['required', 'integer', 'exists:material_master,id'],
            'items.*.quantity' => ['required', 'numeric', 'gt:0'],
            'items.*.bin_id' => ['nullable', 'integer', 'exists:warehouse_bins,id'],
        ]);

        $moves = $this->ops->dispatch(
            (int) $data['warehouse_id'], $data['items'], $request->user(),
            $data['project_id'] ?? null, $data['remarks'] ?? null,
        );

        return WarehouseResource::collection($moves)->response()->setStatusCode(201);
    }

    public function adjust(Request $request): JsonResponse
    {
        $data = $request->validate([
            'warehouse_id' => ['required', 'integer', 'exists:warehouses,id'],
            'material_id' => ['required', 'integer', 'exists:material_master,id'],
            'bin_id' => ['nullable', 'integer', 'exists:warehouse_bins,id'],
            'quantity' => ['required', 'numeric', 'not_in:0'],
            'reason' => ['required', 'string', 'max:500'],
        ]);

        $this->ops->adjust(
            (int) $data['warehouse_id'], (int) $data['material_id'], $data['bin_id'] ?? null,
            (float) $data['quantity'], $data['reason'], $request->user(),
        );

        return response()->json(['message' => 'Stock adjusted.'], 201);
    }

    public function reservations(Request $request): AnonymousResourceCollection
    {
        return WarehouseResource::collection(
            StockReservation::query()
                ->with(['material:id,code,name,unit', 'warehouse:id,code,name', 'project:id,name'])
                ->when($request->query('warehouse_id'), fn ($q, $w) => $q->where('warehouse_id', $w))
                ->when($request->query('project_id'), fn ($q, $p) => $q->where('project_id', $p))
                ->when($request->query('status', 'active'), fn ($q, $s) => $s === 'all' ? $q : $q->where('status', $s))
                ->latest()->paginate(30)
        );
    }

    public function reserve(Request $request): JsonResponse
    {
        $data = $request->validate([
            'warehouse_id' => ['required', 'integer', 'exists:warehouses,id'],
            'material_id' => ['required', 'integer', 'exists:material_master,id'],
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
            'quantity' => ['required', 'numeric', 'gt:0'],
            'needed_by' => ['nullable', 'date'],
            'remarks' => ['nullable', 'string', 'max:500'],
        ]);

        return (new WarehouseResource($this->ops->reserve($data, $request->user())))->response()->setStatusCode(201);
    }

    public function releaseReservation(StockReservation $reservation): WarehouseResource
    {
        return new WarehouseResource($this->ops->release($reservation));
    }

    public function fulfilReservation(Request $request, StockReservation $reservation): WarehouseResource
    {
        $data = $request->validate(['bin_id' => ['nullable', 'integer', 'exists:warehouse_bins,id']]);

        return new WarehouseResource($this->ops->fulfil($reservation, $data['bin_id'] ?? null, $request->user()));
    }
}
