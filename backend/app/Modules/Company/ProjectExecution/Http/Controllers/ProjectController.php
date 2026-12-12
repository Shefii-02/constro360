<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\ProjectExecution\DTOs\ProjectDTO;
use App\Modules\Company\ProjectExecution\Http\Requests\AssignTeamMemberRequest;
use App\Modules\Company\ProjectExecution\Http\Requests\StoreProjectRequest;
use App\Modules\Company\ProjectExecution\Http\Requests\UpdateProjectRequest;
use App\Modules\Company\ProjectExecution\Http\Requests\UpdateProjectStatusRequest;
use App\Modules\Company\ProjectExecution\Http\Resources\ProjectResource;
use App\Modules\Company\ProjectExecution\Models\Project;
use App\Modules\Company\ProjectExecution\Services\ProjectService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class ProjectController extends Controller
{
    public function __construct(private readonly ProjectService $service) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        return ProjectResource::collection(
            $this->service->list($request->only(['status', 'client_id', 'project_manager_id', 'search']))
        );
    }

    public function store(StoreProjectRequest $request): JsonResponse
    {
        $project = $this->service->create(ProjectDTO::fromArray($request->validated()));

        return (new ProjectResource($project))->response()->setStatusCode(201);
    }

    public function show(Project $project): ProjectResource
    {
        return new ProjectResource($this->service->find($project->id));
    }

    public function update(UpdateProjectRequest $request, Project $project): ProjectResource
    {
        return new ProjectResource($this->service->update($project, $request->validated()));
    }

    public function destroy(Project $project): JsonResponse
    {
        $this->service->delete($project);

        return response()->json(null, 204);
    }

    public function updateStatus(UpdateProjectStatusRequest $request, Project $project): ProjectResource
    {
        return new ProjectResource($this->service->updateStatus($project, $request->validated('status')));
    }

    public function assignTeamMember(AssignTeamMemberRequest $request, Project $project): JsonResponse
    {
        $this->service->assignTeamMember($project, (int) $request->validated('user_id'), $request->validated('role_in_project'));

        return response()->json(['message' => 'Team member assigned.'], 201);
    }

    public function removeTeamMember(Project $project, int $userId): JsonResponse
    {
        $this->service->removeTeamMember($project, $userId);

        return response()->json(null, 204);
    }
}
