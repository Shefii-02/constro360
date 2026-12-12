<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\ProjectExecution\DTOs\WbsItemDTO;
use App\Modules\Company\ProjectExecution\Models\Activity;
use App\Modules\Company\ProjectExecution\Models\Milestone;
use App\Modules\Company\ProjectExecution\Models\Project;
use App\Modules\Company\ProjectExecution\Models\WbsItem;
use App\Modules\Company\ProjectExecution\Services\WbsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class WbsController extends Controller
{
    public function __construct(private readonly WbsService $service) {}

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'project_id' => ['required', 'integer', 'exists:projects,id'],
            'parent_id' => ['nullable', 'integer', 'exists:wbs_items,id'],
            'name' => ['required', 'string', 'max:200'],
            'sequence' => ['nullable', 'integer'],
        ]);

        $wbsItem = $this->service->createWbsItem(WbsItemDTO::fromArray($data));

        return response()->json($wbsItem, 201);
    }

    /** WBS tree with activities, plus milestones — everything the Gantt needs in one call. */
    public function schedule(Project $project): JsonResponse
    {
        $items = WbsItem::query()
            ->where('project_id', $project->id)
            ->with(['activities' => fn ($q) => $q->orderBy('planned_start')->orderBy('id')])
            ->orderBy('sequence')->orderBy('id')
            ->get();

        return response()->json(['data' => [
            'wbs_items' => $items,
            'milestones' => Milestone::query()->where('project_id', $project->id)->orderBy('target_date')->get(),
        ]]);
    }

    public function updateActivity(Request $request, Activity $activity): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:200'],
            'planned_start' => ['sometimes', 'nullable', 'date'],
            'planned_end' => ['sometimes', 'nullable', 'date', 'after_or_equal:planned_start'],
            'actual_start' => ['sometimes', 'nullable', 'date'],
            'actual_end' => ['sometimes', 'nullable', 'date', 'after_or_equal:actual_start'],
            'status' => ['sometimes', 'in:not_started,in_progress,completed,delayed'],
        ]);
        // Keep actuals consistent with status unless the caller set them explicitly.
        if (($data['status'] ?? null) === 'in_progress' && ! $activity->actual_start && ! array_key_exists('actual_start', $data)) {
            $data['actual_start'] = now()->toDateString();
        }
        if (($data['status'] ?? null) === 'completed' && ! array_key_exists('actual_end', $data)) {
            $data['actual_end'] = now()->toDateString();
            $data['actual_start'] = $data['actual_start'] ?? $activity->actual_start?->toDateString() ?? $data['actual_end'];
        }
        $activity->update($data);

        return response()->json(['data' => $activity->fresh()]);
    }

    public function updateMilestone(Request $request, Milestone $milestone): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:200'],
            'target_date' => ['sometimes', 'required', 'date'],
        ]);
        $milestone->update($data);

        return response()->json(['data' => $milestone->fresh()]);
    }

    public function destroyMilestone(Milestone $milestone): JsonResponse
    {
        $milestone->delete();

        return response()->json(null, 204);
    }

    public function storeActivity(Request $request, WbsItem $wbsItem): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:200'],
            'planned_start' => ['nullable', 'date'],
            'planned_end' => ['nullable', 'date', 'after_or_equal:planned_start'],
            'dependency_id' => ['nullable', 'integer', 'exists:activities,id'],
        ]);
        $data['status'] = 'not_started';

        $activity = $this->service->addActivity($wbsItem, $data);

        return response()->json($activity, 201);
    }
}
