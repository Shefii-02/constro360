<?php

declare(strict_types=1);

namespace App\Modules\Company\Contractor\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Contractor\DTOs\WorkOrderDTO;
use App\Modules\Company\Contractor\Http\Requests\StoreWorkOrderRequest;
use App\Modules\Company\Contractor\Http\Resources\WorkOrderResource;
use App\Modules\Company\Contractor\Models\WorkOrder;
use App\Modules\Company\Contractor\Services\WorkOrderService;
use Illuminate\Http\JsonResponse;

final class WorkOrderController extends Controller
{
    public function __construct(private readonly WorkOrderService $service) {}

    public function store(StoreWorkOrderRequest $request): JsonResponse
    {
        $workOrder = $this->service->create(WorkOrderDTO::fromArray($request->validated()));

        return (new WorkOrderResource($workOrder))->response()->setStatusCode(201);
    }

    public function complete(WorkOrder $workOrder): WorkOrderResource
    {
        return new WorkOrderResource($this->service->complete($workOrder));
    }

    public function terminate(WorkOrder $workOrder): WorkOrderResource
    {
        return new WorkOrderResource($this->service->terminate($workOrder));
    }
}
