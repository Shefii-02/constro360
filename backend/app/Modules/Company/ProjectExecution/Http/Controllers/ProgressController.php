<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\ProjectExecution\Http\Requests\StoreDelayRequest;
use App\Modules\Company\ProjectExecution\Http\Requests\StoreMilestoneRequest;
use App\Modules\Company\ProjectExecution\Http\Requests\StoreProgressUpdateRequest;
use App\Modules\Company\ProjectExecution\Models\Milestone;
use App\Modules\Company\ProjectExecution\Models\Project;
use App\Modules\Company\ProjectExecution\Services\ProgressService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class ProgressController extends Controller
{
    public function __construct(private readonly ProgressService $service) {}

    public function storeProgress(StoreProgressUpdateRequest $request, Project $project): JsonResponse
    {
        $update = $this->service->logProgress($project, $request->validated(), $request->user());

        return response()->json($update, 201);
    }

    public function storeMilestone(StoreMilestoneRequest $request, Project $project): JsonResponse
    {
        $milestone = $this->service->addMilestone($project, $request->validated());

        return response()->json($milestone, 201);
    }

    public function achieveMilestone(Request $request, Milestone $milestone): JsonResponse
    {
        $data = $request->validate(['actual_date' => ['required', 'date']]);
        $milestone = $this->service->markMilestoneAchieved($milestone, $data['actual_date']);

        return response()->json($milestone);
    }

    public function storeDelay(StoreDelayRequest $request, Project $project): JsonResponse
    {
        $delay = $this->service->logDelay($project, $request->validated(), $request->user());

        return response()->json($delay, 201);
    }
}
