<?php

declare(strict_types=1);

namespace App\Modules\Company\Safety\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Safety\Http\Resources\SafetyResource;
use App\Modules\Company\Safety\Models\PpeCheck;
use App\Modules\Company\Safety\Models\SafetyCertification;
use App\Modules\Company\Safety\Models\SafetyTraining;
use App\Modules\Company\Safety\Services\SafetyReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * PPE checks, training records, certifications and the compliance report.
 */
final class SafetyComplianceController extends Controller
{
    public function __construct(private readonly SafetyReportService $reports) {}

    public function ppeChecks(Request $request): AnonymousResourceCollection
    {
        return SafetyResource::collection(
            PpeCheck::query()->with('checker:id,name')
                ->when($request->query('project_id'), fn ($q, $id) => $q->where('project_id', $id))
                ->latest('check_date')->paginate(20)
        );
    }

    public function storePpeCheck(Request $request): JsonResponse
    {
        $data = $request->validate([
            'project_id' => ['required', 'integer', 'exists:projects,id'],
            'check_date' => ['required', 'date'],
            'workers_checked' => ['required', 'integer', 'min:1'],
            'workers_compliant' => ['required', 'integer', 'min:0', 'lte:workers_checked'],
            'missing_items' => ['nullable', 'array'],
            'missing_items.*' => ['integer', 'min:0'],
            'remarks' => ['nullable', 'string', 'max:2000'],
        ]);

        $check = PpeCheck::query()->create($data + ['checked_by' => $request->user()->id]);

        return (new SafetyResource($check))->response()->setStatusCode(201);
    }

    public function trainings(Request $request): AnonymousResourceCollection
    {
        return SafetyResource::collection(
            SafetyTraining::query()
                ->when($request->query('project_id'), fn ($q, $id) => $q->where('project_id', $id))
                ->when($request->query('type'), fn ($q, $t) => $q->where('type', $t))
                ->latest('training_date')->paginate(20)
        );
    }

    public function storeTraining(Request $request): JsonResponse
    {
        $data = $request->validate([
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
            'title' => ['required', 'string', 'max:200'],
            'type' => ['required', 'in:induction,toolbox_talk,first_aid,fire_safety,working_at_height,equipment,other'],
            'training_date' => ['required', 'date'],
            'trainer' => ['nullable', 'string', 'max:150'],
            'duration_hours' => ['required', 'numeric', 'min:0.25', 'max:200'],
            'attendees' => ['nullable', 'array'],
            'attendees.*.name' => ['required', 'string', 'max:150'],
            'attendees.*.labourer_id' => ['nullable', 'integer', 'exists:labourers,id'],
            'topics' => ['nullable', 'string', 'max:5000'],
        ]);

        return (new SafetyResource(SafetyTraining::query()->create($data)))->response()->setStatusCode(201);
    }

    public function certifications(Request $request): AnonymousResourceCollection
    {
        $status = $request->query('status');

        return SafetyResource::collection(
            SafetyCertification::query()
                ->when($status === 'expired', fn ($q) => $q->whereDate('expiry_date', '<', now()))
                ->when($status === 'expiring_soon', fn ($q) => $q->whereBetween('expiry_date', [now()->toDateString(), now()->addDays(30)->toDateString()]))
                ->when($request->query('search'), fn ($q, $s) => $q->where(fn ($w) => $w
                    ->where('holder_name', 'like', "%{$s}%")->orWhere('certificate_name', 'like', "%{$s}%")))
                ->orderByRaw('expiry_date is null, expiry_date asc')->paginate(20)
        );
    }

    public function storeCertification(Request $request): JsonResponse
    {
        $data = $request->validate([
            'labourer_id' => ['nullable', 'integer', 'exists:labourers,id'],
            'user_id' => ['nullable', 'integer', 'exists:users,id'],
            'holder_name' => ['required', 'string', 'max:150'],
            'certificate_name' => ['required', 'string', 'max:200'],
            'issuer' => ['nullable', 'string', 'max:150'],
            'certificate_no' => ['nullable', 'string', 'max:100'],
            'issue_date' => ['nullable', 'date'],
            'expiry_date' => ['nullable', 'date', 'after_or_equal:issue_date'],
        ]);

        return (new SafetyResource(SafetyCertification::query()->create($data)))->response()->setStatusCode(201);
    }

    public function destroyCertification(SafetyCertification $certification): JsonResponse
    {
        $certification->delete();

        return response()->json(null, 204);
    }

    public function complianceReport(Request $request): JsonResponse
    {
        $data = $request->validate([
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
        ]);

        return response()->json(['data' => $this->reports->compliance(
            isset($data['project_id']) ? (int) $data['project_id'] : null,
            $data['from'] ?? null,
            $data['to'] ?? null,
        )]);
    }
}
