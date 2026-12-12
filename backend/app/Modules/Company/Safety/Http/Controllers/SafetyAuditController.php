<?php

declare(strict_types=1);

namespace App\Modules\Company\Safety\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Safety\Http\Requests\CompleteSafetyAuditRequest;
use App\Modules\Company\Safety\Http\Resources\SafetyResource;
use App\Modules\Company\Safety\Models\SafetyAudit;
use App\Modules\Company\Safety\Models\SafetyChecklist;
use App\Modules\Company\Safety\Services\SafetyAuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class SafetyAuditController extends Controller
{
    public function __construct(private readonly SafetyAuditService $service) {}

    public function checklists(Request $request): AnonymousResourceCollection
    {
        return SafetyResource::collection(
            SafetyChecklist::query()
                ->when($request->query('category'), fn ($q, $c) => $q->where('category', $c))
                ->orderBy('name')->get()
        );
    }

    public function storeChecklist(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'category' => ['required', 'in:general,scaffolding,excavation,electrical,working_at_height,fire,ppe,housekeeping,machinery'],
            'items' => ['required', 'array', 'min:1'],
            'items.*' => ['required', 'string', 'max:255'],
        ]);

        return (new SafetyResource(SafetyChecklist::query()->create($data)))->response()->setStatusCode(201);
    }

    public function updateChecklist(Request $request, SafetyChecklist $checklist): SafetyResource
    {
        $checklist->update($request->validate([
            'name' => ['sometimes', 'string', 'max:150'],
            'category' => ['sometimes', 'in:general,scaffolding,excavation,electrical,working_at_height,fire,ppe,housekeeping,machinery'],
            'items' => ['sometimes', 'array', 'min:1'],
            'items.*' => ['required', 'string', 'max:255'],
            'is_active' => ['sometimes', 'boolean'],
        ]));

        return new SafetyResource($checklist);
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        return SafetyResource::collection($this->service->list($request->only(['project_id', 'type', 'status', 'per_page'])));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'project_id' => ['required', 'integer', 'exists:projects,id'],
            'safety_checklist_id' => ['nullable', 'integer', 'exists:safety_checklists,id'],
            'type' => ['required', 'in:daily_checklist,weekly_audit,monthly_audit,external_audit'],
            'audit_date' => ['required', 'date'],
            'auditor_id' => ['nullable', 'integer', 'exists:users,id'],
        ]);

        return (new SafetyResource($this->service->schedule($data)))->response()->setStatusCode(201);
    }

    public function show(SafetyAudit $audit): SafetyResource
    {
        return new SafetyResource($audit->load(['checklist', 'auditor:id,name', 'project:id,name']));
    }

    public function complete(CompleteSafetyAuditRequest $request, SafetyAudit $audit): SafetyResource
    {
        return new SafetyResource($this->service->complete(
            $audit,
            $request->validated('results'),
            $request->validated('remarks'),
            $request->user(),
        ));
    }
}
