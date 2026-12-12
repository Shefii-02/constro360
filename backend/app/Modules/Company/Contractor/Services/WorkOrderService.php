<?php

declare(strict_types=1);

namespace App\Modules\Company\Contractor\Services;

use App\Modules\Company\Contractor\DTOs\WorkOrderDTO;
use App\Modules\Company\Contractor\Models\WorkOrder;

final class WorkOrderService
{
    public function create(WorkOrderDTO $dto): WorkOrder
    {
        return WorkOrder::query()->create($dto->toArray());
    }

    public function terminate(WorkOrder $workOrder): WorkOrder
    {
        $workOrder->update(['status' => 'terminated']);

        return $workOrder->fresh();
    }

    public function complete(WorkOrder $workOrder): WorkOrder
    {
        $workOrder->update(['status' => 'completed']);

        return $workOrder->fresh();
    }
}
