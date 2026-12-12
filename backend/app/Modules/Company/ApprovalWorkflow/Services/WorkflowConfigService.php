<?php

declare(strict_types=1);

namespace App\Modules\Company\ApprovalWorkflow\Services;

use App\Modules\Company\ApprovalWorkflow\DTOs\WorkflowDTO;
use App\Modules\Company\ApprovalWorkflow\Models\ApprovalWorkflow;
use App\Modules\Company\ApprovalWorkflow\Repositories\Contracts\WorkflowRepositoryInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Admin-side: define a workflow (e.g. "PO approval") as an ordered list of
 * role-based levels. This is what makes approvals configurable per company
 * instead of hardcoded per module — a company can require single-level PO
 * approval while another requires department -> finance -> management.
 */
final class WorkflowConfigService
{
    public function __construct(private readonly WorkflowRepositoryInterface $workflows) {}

    public function define(WorkflowDTO $dto): ApprovalWorkflow
    {
        if (empty($dto->levels)) {
            throw ValidationException::withMessages(['levels' => 'A workflow must have at least one approval level.']);
        }

        $sequences = array_map(fn ($l) => $l->sequence, $dto->levels);
        if ($sequences !== range(1, count($sequences))) {
            throw ValidationException::withMessages(['levels' => 'Level sequences must be consecutive starting from 1.']);
        }

        return DB::transaction(function () use ($dto) {
            $workflow = $this->workflows->create([
                'module_name' => $dto->moduleName,
                'name' => $dto->name,
                'levels_count' => count($dto->levels),
            ]);

            $workflow->levels()->createMany(array_map(fn ($l) => [
                'sequence' => $l->sequence,
                'approver_role_id' => $l->approverRoleId,
                'escalation_hours' => $l->escalationHours,
            ], $dto->levels));

            return $workflow->fresh('levels');
        });
    }
}
