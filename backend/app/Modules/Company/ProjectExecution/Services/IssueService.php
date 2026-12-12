<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Services;

use App\Models\User;
use App\Modules\Company\ProjectExecution\DTOs\IssueDTO;
use App\Modules\Company\ProjectExecution\Models\Issue;

final class IssueService
{
    public function create(IssueDTO $dto, User $actor): Issue
    {
        $data = $dto->toArray();
        $data['raised_by'] = $actor->id;

        return Issue::query()->create($data);
    }

    public function updateStatus(Issue $issue, string $status): Issue
    {
        $issue->update(['status' => $status]);

        return $issue->fresh();
    }
}
