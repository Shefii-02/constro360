<?php

declare(strict_types=1);

namespace App\Modules\Company\Procurement\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\ApprovalWorkflow\Support\ApprovalGate;
use App\Modules\Company\Procurement\DTOs\PurchaseOrderDTO;
use App\Modules\Company\Procurement\Http\Requests\StorePurchaseOrderRequest;
use App\Modules\Company\Procurement\Http\Resources\PurchaseOrderResource;
use App\Modules\Company\Procurement\Models\PurchaseOrder;
use App\Modules\Company\Procurement\Services\PurchaseOrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class PurchaseOrderController extends Controller
{
    public function __construct(
        private readonly PurchaseOrderService $service,
        private readonly ApprovalGate $approvals,
    ) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $page = $this->service->list($request->only(['vendor_id', 'status']));
        $approval = $this->approvals->summaries('po', $page->getCollection()->pluck('id')->all());
        $page->getCollection()->each(fn ($po) => $po->setAttribute('approval', $approval[$po->id] ?? null));

        return PurchaseOrderResource::collection($page);
    }

    public function store(StorePurchaseOrderRequest $request): JsonResponse
    {
        $po = $this->service->create(PurchaseOrderDTO::fromArray($request->validated()), $request->user());
        $this->approvals->submitIfConfigured($request->user(), 'po', $po->id);
        $po->setAttribute('approval', $this->approvals->summaries('po', [$po->id])[$po->id] ?? null);

        return (new PurchaseOrderResource($po))->response()->setStatusCode(201);
    }

    public function show(PurchaseOrder $purchaseOrder): PurchaseOrderResource
    {
        return new PurchaseOrderResource($this->service->find($purchaseOrder->id));
    }

    public function approve(PurchaseOrder $purchaseOrder, Request $request): PurchaseOrderResource
    {
        $this->approvals->guard('po', $purchaseOrder->id);

        return new PurchaseOrderResource($this->service->approve($purchaseOrder, $request->user()));
    }

    public function cancel(PurchaseOrder $purchaseOrder, Request $request): PurchaseOrderResource
    {
        $po = $this->service->cancel($purchaseOrder);
        $this->approvals->withdraw('po', $po->id, $request->user(), 'Purchase order cancelled');

        return new PurchaseOrderResource($po);
    }
}
