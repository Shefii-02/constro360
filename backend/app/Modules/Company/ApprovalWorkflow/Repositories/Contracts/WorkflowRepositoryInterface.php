<?php

declare(strict_types=1);

namespace App\Modules\Company\ApprovalWorkflow\Repositories\Contracts;

use App\Modules\Company\ApprovalWorkflow\Models\ApprovalWorkflow;

interface WorkflowRepositoryInterface
{
    public function findOrFail(int $id): ApprovalWorkflow;

    public function findForModule(string $moduleName): ?ApprovalWorkflow;

    public function create(array $data): ApprovalWorkflow;
}
