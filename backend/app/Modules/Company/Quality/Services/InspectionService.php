<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\Services;

use App\Models\User;
use App\Modules\Company\Quality\DTOs\InspectionDTO;
use App\Modules\Company\Quality\Models\Inspection;
use App\Modules\Company\Quality\Repositories\Contracts\InspectionRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

final class InspectionService
{
    public function __construct(
        private readonly InspectionRepositoryInterface $inspections,
        private readonly NcrService $ncrService,
    ) {}

    public function list(array $filters): LengthAwarePaginator
    {
        return $this->inspections->paginate($filters);
    }

    public function find(int $id): Inspection
    {
        return $this->inspections->findOrFail($id);
    }

    public function schedule(InspectionDTO $dto): Inspection
    {
        return $this->inspections->create($dto->toArray());
    }

    /**
     * Records checklist item results and, if ANY item fails, automatically
     * raises an NCR against this inspection — this is the "Checklists ->
     * NCR Management" link from the proposal made concrete: a failed
     * inspection doesn't just sit there, it generates the tracked
     * non-conformance that corrective actions get assigned against.
     *
     * @param  array<int, array{checklist_id?:int, item_text:string, result:string, remarks?:string}>  $items
     */
    public function completeWithResults(Inspection $inspection, array $items, User $actor): Inspection
    {
        $inspection->checklistItems()->createMany($items);
        $inspection->update(['status' => 'completed']);
        $inspection = $inspection->fresh('checklistItems');

        if ($inspection->hasFailedItems()) {
            $failedDescriptions = $inspection->checklistItems
                ->where('result', 'fail')
                ->pluck('item_text')
                ->implode('; ');

            $this->ncrService->raise($inspection, "Failed items: {$failedDescriptions}");
        }

        return $inspection->fresh(['checklistItems', 'ncrs']);
    }
}
