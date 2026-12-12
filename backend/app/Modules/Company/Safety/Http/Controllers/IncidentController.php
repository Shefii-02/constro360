<?php

declare(strict_types=1);

namespace App\Modules\Company\Safety\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Safety\Http\Requests\StoreIncidentRequest;
use App\Modules\Company\Safety\Http\Resources\SafetyResource;
use App\Modules\Company\Safety\Models\SafetyIncident;
use App\Modules\Company\Safety\Services\IncidentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class IncidentController extends Controller
{
    public function __construct(private readonly IncidentService $service) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        return SafetyResource::collection($this->service->list(
            $request->only(['project_id', 'type', 'severity', 'status', 'per_page'])
        ));
    }

    public function store(StoreIncidentRequest $request): JsonResponse
    {
        $incident = $this->service->report($request->validated(), $request->user());

        return (new SafetyResource($incident))->response()->setStatusCode(201);
    }

    public function show(SafetyIncident $incident): SafetyResource
    {
        return new SafetyResource($incident->load(['project:id,name', 'reporter:id,name', 'investigator:id,name']));
    }

    public function investigate(Request $request, SafetyIncident $incident): SafetyResource
    {
        $data = $request->validate(['investigator_id' => ['required', 'integer', 'exists:users,id']]);

        return new SafetyResource($this->service->startInvestigation($incident, (int) $data['investigator_id']));
    }

    public function findings(Request $request, SafetyIncident $incident): SafetyResource
    {
        $data = $request->validate([
            'root_cause' => ['required', 'string', 'max:5000'],
            'corrective_action' => ['required', 'string', 'max:5000'],
            'action_due_date' => ['nullable', 'date'],
        ]);

        return new SafetyResource($this->service->recordFindings($incident, $data));
    }

    public function close(SafetyIncident $incident): SafetyResource
    {
        return new SafetyResource($this->service->close($incident));
    }
}
