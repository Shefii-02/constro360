<?php

declare(strict_types=1);

namespace App\Modules\Company\Analytics\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Analytics\Http\Requests\AnalyticsRangeRequest;
use App\Modules\Company\Analytics\Services\InventoryAnalyticsService;
use App\Modules\Company\ProjectExecution\Models\Project;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class InventoryAnalyticsController extends Controller
{
    public function __construct(private readonly InventoryAnalyticsService $service) {}

    public function turnover(AnalyticsRangeRequest $request, Project $project): JsonResponse
    {
        return response()->json(
            $this->service->turnover($project->id, $request->validated('from_date'), $request->validated('to_date'))
        );
    }

    public function reorderAlerts(Project $project): JsonResponse
    {
        return response()->json($this->service->reorderAlerts($project->id));
    }

    public function slowMoving(Project $project, Request $request): JsonResponse
    {
        $days = (int) $request->query('days', 90);

        return response()->json($this->service->slowMovingStock($project->id, $days));
    }
}
