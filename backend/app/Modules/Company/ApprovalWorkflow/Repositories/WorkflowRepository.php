<?php

declare(strict_types=1);

namespace App\Modules\Company\ApprovalWorkflow\Repositories;

use App\Modules\Company\ApprovalWorkflow\Models\ApprovalWorkflow;
use App\Modules\Company\ApprovalWorkflow\Repositories\Contracts\WorkflowRepositoryInterface;

final class WorkflowRepository implements WorkflowRepositoryInterface
{
    public function findOrFail(int $id): ApprovalWorkflow
    {
        return ApprovalWorkflow::query()->with('levels.approverRole')->findOrFail($id);
    }

    public function findForModule(string $moduleName): ?ApprovalWorkflow
    {
        return ApprovalWorkflow::query()->with('levels')->where('module_name', $moduleName)->first();
    }

    public function create(array $data): ApprovalWorkflow
    {
        return ApprovalWorkflow::query()->create($data);
    }
}
