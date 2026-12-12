<?php

declare(strict_types=1);

namespace App\Modules\Company\Warehouse\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\ApprovalWorkflow\Support\ApprovalGate;
use App\Modules\Company\Warehouse\Http\Resources\WarehouseResource;
use App\Modules\Company\Warehouse\Models\WarehouseTransfer;
use App\Modules\Company\Warehouse\Services\TransferService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class WarehouseTransferController extends Controller
{
    private const WITH = ['items.material:id,code,name,unit', 'fromWarehouse:id,code,name', 'toWarehouse:id,code,name', 'requester:id,name', 'approver:id,name'];

    public function __construct(
        private readonly TransferService $transfers,
        private readonly ApprovalGate $approvals,
    ) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $page = WarehouseTransfer::query()->with(self::WITH)
            ->when($request->query('status'), fn ($q, $s) => $q->where('status', $s))
            ->when($request->query('warehouse_id'), fn ($q, $w) => $q->where(fn ($x) => $x
                ->where('from_warehouse_id', $w)->orWhere('to_warehouse_id', $w)))
            ->latest()->paginate(30);
        $approval = $this->approvals->summaries('warehouse_transfer', $page->getCollection()->pluck('id')->all());
        $page->getCollection()->each(fn ($t) => $t->setAttribute('approval', $approval[$t->id] ?? null));

        return WarehouseResource::collection($page);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'from_warehouse_id' => ['required', 'integer', 'exists:warehouses,id'],
            'to_warehouse_id' => ['required', 'integer', 'exists:warehouses,id', 'different:from_warehouse_id'],
            'needed_by' => ['nullable', 'date'],
            'remarks' => ['nullable', 'string', 'max:2000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.material_id' => ['required', 'integer', 'distinct', 'exists:material_master,id'],
            'items.*.quantity' => ['required', 'numeric', 'gt:0'],
        ]);
        $items = $data['items'];
        unset($data['items']);

        $transfer = $this->transfers->request($data, $items, $request->user());
        $this->approvals->submitIfConfigured($request->user(), 'warehouse_transfer', $transfer->id, $data['remarks'] ?? null);
        $transfer->setAttribute('approval', $this->approvals->summaries('warehouse_transfer', [$transfer->id])[$transfer->id] ?? null);

        return (new WarehouseResource($transfer->load(self::WITH)))->response()->setStatusCode(201);
    }

    public function show(WarehouseTransfer $transfer): WarehouseResource
    {
        $transfer->setAttribute('approval', $this->approvals->summaries('warehouse_transfer', [$transfer->id])[$transfer->id] ?? null);

        return new WarehouseResource($transfer->load(self::WITH));
    }

    public function approve(Request $request, WarehouseTransfer $transfer): WarehouseResource
    {
        $this->approvals->guard('warehouse_transfer', $transfer->id);

        return new WarehouseResource($this->transfers->approve($transfer, $request->user())->load(self::WITH));
    }

    public function reject(Request $request, WarehouseTransfer $transfer): WarehouseResource
    {
        $this->approvals->guard('warehouse_transfer', $transfer->id);
        $reason = $request->validate(['reason' => ['nullable', 'string', 'max:500']])['reason'] ?? null;

        return new WarehouseResource($this->transfers->reject($transfer, $request->user(), $reason)->load(self::WITH));
    }

    public function dispatch(Request $request, WarehouseTransfer $transfer): WarehouseResource
    {
        $vehicle = $request->validate(['vehicle_no' => ['nullable', 'string', 'max:30']])['vehicle_no'] ?? null;

        return new WarehouseResource($this->transfers->dispatch($transfer, $request->user(), $vehicle)->load(self::WITH));
    }

    public function receive(Request $request, WarehouseTransfer $transfer): WarehouseResource
    {
        $data = $request->validate([
            'bin_id' => ['nullable', 'integer', 'exists:warehouse_bins,id'],
            'received' => ['nullable', 'array'],
            'received.*' => ['numeric', 'min:0'],
        ]);

        return new WarehouseResource(
            $this->transfers->receive($transfer, $data['received'] ?? [], $request->user(), $data['bin_id'] ?? null)->load(self::WITH)
        );
    }

    public function cancel(Request $request, WarehouseTransfer $transfer): WarehouseResource
    {
        $cancelled = $this->transfers->cancel($transfer);
        $this->approvals->withdraw('warehouse_transfer', $transfer->id, $request->user(), 'Transfer cancelled');

        return new WarehouseResource($cancelled->load(self::WITH));
    }
}
