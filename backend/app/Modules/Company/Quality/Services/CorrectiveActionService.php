<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\Services;

use App\Modules\Company\Quality\DTOs\CorrectiveActionDTO;
use App\Modules\Company\Quality\Models\CorrectiveAction;
use App\Modules\Company\Quality\Models\Ncr;
use Illuminate\Support\Facades\DB;

/**
 * complete() closes the corrective action AND, if this was the NCR's
 * last outstanding action, auto-closes the NCR itself — mirrors the
 * "auto-complete once everything underneath is done" pattern used for
 * PO completion (Procurement) and invoice status (Finance).
 */
final class CorrectiveActionService
{
    public function __construct(private readonly NcrService $ncrService) {}

    public function assign(Ncr $ncr, CorrectiveActionDTO $dto): CorrectiveAction
    {
        return $ncr->correctiveActions()->create($dto->toArray());
    }

    public function complete(CorrectiveAction $action): CorrectiveAction
    {
        return DB::transaction(function () use ($action) {
            $action->update(['status' => 'completed']);
            $ncr = $action->ncr;

            if ($ncr->fresh()->isResolved()) {
                $this->ncrService->close($ncr);
            }

            return $action->fresh();
        });
    }
}
