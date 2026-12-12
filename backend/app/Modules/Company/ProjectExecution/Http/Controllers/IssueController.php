<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\ProjectExecution\DTOs\IssueDTO;
use App\Modules\Company\ProjectExecution\Http\Requests\StoreIssueRequest;
use App\Modules\Company\ProjectExecution\Http\Resources\IssueResource;
use App\Modules\Company\ProjectExecution\Models\Issue;
use App\Modules\Company\ProjectExecution\Services\IssueService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class IssueController extends Controller
{
    public function __construct(private readonly IssueService $service) {}

    public function store(StoreIssueRequest $request): JsonResponse
    {
        $issue = $this->service->create(IssueDTO::fromArray($request->validated()), $request->user());

        return (new IssueResource($issue))->response()->setStatusCode(201);
    }

    public function updateStatus(Request $request, Issue $issue): IssueResource
    {
        $data = $request->validate(['status' => ['required', 'in:in_progress,resolved,closed']]);

        return new IssueResource($this->service->updateStatus($issue, $data['status']));
    }
}
