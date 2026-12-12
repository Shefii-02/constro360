<?php

declare(strict_types=1);

namespace App\Modules\Company\Analytics\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Analytics\Services\ProjectAnalyticsService;
use App\Modules\Company\ProjectExecution\Models\Project;
use Illuminate\Http\JsonResponse;

final class ProjectAnalyticsController extends Controller
{
    public function __construct(private readonly ProjectAnalyticsService $service) {}

    public function progress(Project $project): JsonResponse
    {
        return response()->json($this->service->progress($project->id));
    }

    public function budgetVsActual(Project $project): JsonResponse
    {
        return response()->json($this->service->budgetVsActual($project->id));
    }

    public function resourceUtilization(Project $project): JsonResponse
    {
        return response()->json($this->service->resourceUtilization($project->id));
    }
}
