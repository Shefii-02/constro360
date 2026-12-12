<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Services;

use App\Modules\Company\ProjectExecution\DTOs\WbsItemDTO;
use App\Modules\Company\ProjectExecution\Models\Activity;
use App\Modules\Company\ProjectExecution\Models\WbsItem;
use App\Modules\Company\Shared\Services\FeatureAccessService;
use Illuminate\Validation\ValidationException;

final class WbsService
{
    public function __construct(private readonly FeatureAccessService $access) {}

    public function createWbsItem(WbsItemDTO $dto): WbsItem
    {
        return WbsItem::query()->create($dto->toArray());
    }

    public function addActivity(WbsItem $wbsItem, array $data): Activity
    {
        if (! $this->access->isFeatureEnabled('PROJECT_EXECUTION.WBS_PLANNING')) {
            throw ValidationException::withMessages(['feature' => 'WBS Planning is not enabled for this account.']);
        }

        return $wbsItem->activities()->create($data);
    }

    public function recordActualDates(Activity $activity, ?string $actualStart, ?string $actualEnd): Activity
    {
        $status = $activity->status;

        if ($actualEnd) {
            $status = 'completed';
        } elseif ($actualStart) {
            $status = 'in_progress';
        }

        $activity->update([
            'actual_start' => $actualStart ?? $activity->actual_start,
            'actual_end' => $actualEnd ?? $activity->actual_end,
            'status' => $status,
        ]);

        return $activity->fresh();
    }
}
