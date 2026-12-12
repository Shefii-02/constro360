<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\CRM\DTOs\LeadDTO;
use App\Modules\Company\CRM\Http\Requests\StoreLeadRequest;
use App\Modules\Company\CRM\Http\Requests\UpdateLeadStatusRequest;
use App\Modules\Company\CRM\Http\Resources\LeadCollection;
use App\Modules\Company\CRM\Http\Resources\LeadResource;
use App\Modules\Company\CRM\Models\Lead;
use App\Modules\Company\CRM\Services\LeadService;
use App\Models\User;
use App\Modules\Company\CRM\Exports\LeadsExport;
use App\Modules\Company\CRM\Imports\LeadsImport;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Maatwebsite\Excel\Facades\Excel;

/**
 * Thin controller: validate (via FormRequest) -> DTO -> Service -> Resource.
 * No business logic lives here — that's the whole point of the layering.
 */
final class LeadController extends Controller
{
    public function __construct(private readonly LeadService $service) {}

    public function index(Request $request): LeadCollection
    {
        $leads = $this->service->list($request->only([
            'status',
            'status_in',
            'assignment',
            'assigned_to',
            'source_id',
            'campaign_id',
            'search',
            'per_page',
        ]));

        return new LeadCollection($leads);
    }

    public function store(StoreLeadRequest $request): JsonResponse
    {
        $dto = LeadDTO::fromArray($request->validated());
        $lead = $this->service->create($dto, $request->user());

        return (new LeadResource($lead))->response()->setStatusCode(201);
    }

    public function show(Lead $lead): LeadResource
    {
        return new LeadResource($this->service->find($lead->id));
    }

    public function updateStatus(UpdateLeadStatusRequest $request, Lead $lead): LeadResource
    {
        $updated = $this->service->updateStatus(
            $lead,
            $request->validated('status'),
            $request->user(),
            $request->validated('lost_reason')
        );

        return new LeadResource($updated);
    }

    public function update(Request $request, Lead $lead): LeadResource
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'phone' => ['required', 'string', 'regex:/^[0-9]{10}$/'],
            'email' => ['nullable', 'email', 'max:150'],
            'source_id' => ['nullable', 'integer', 'exists:lead_sources,id'],
            'campaign_id' => ['nullable', 'integer', 'exists:campaigns,id'],
            'inquiry_type' => ['required', 'in:residential,commercial,industrial,renovation,other'],
            'estimated_value' => ['nullable', 'numeric', 'min:0'],
            'assigned_to' => ['nullable', 'integer', 'exists:users,id'],
            'assigned_employee_id' => ['nullable', 'integer', 'exists:employees,id', 'prohibits:assigned_to'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        return new LeadResource($this->service->update($lead, $data, $request->user()));
    }

    public function assign(Request $request, Lead $lead): LeadResource
    {
        $data = $request->validate([
            'assigned_to' => ['nullable', 'integer', 'exists:users,id'],
            // For employees who have no login; mutually exclusive with assigned_to.
            'assigned_employee_id' => ['nullable', 'integer', 'exists:employees,id', 'prohibits:assigned_to'],
        ]);

        return new LeadResource($this->service->assign(
            $lead,
            $data['assigned_to'] ?? null,
            $request->user(),
            $data['assigned_employee_id'] ?? null
        ));
    }

    public function staff(Request $request): JsonResponse
    {
        $users = User::query()
            ->where('status', 'active')
            ->orderBy('name')
            ->get(['id', 'name', 'email']);

        // Default: everyone who can own a lead. `users_only=1` returns just the login accounts
        // (for pickers that need a user id, e.g. activity and opportunity forms).
        if ($request->boolean('users_only')) {
            return response()->json($users);
        }

        // Also offer HR employees who have no login. Employees linked to a
        // user are already covered by that user's row.
        $employees = DB::table('employees')
            ->whereNull('user_id')
            ->where('status', 'active')
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'employee_code']);

        $options = $users->map(fn ($u) => ['key' => 'u:'.$u->id, 'id' => $u->id, 'name' => $u->name, 'email' => $u->email])
            ->concat($employees->map(fn ($e) => ['key' => 'e:'.$e->id, 'id' => null, 'name' => $e->name, 'email' => $e->email, 'employee_code' => $e->employee_code]))
            ->sortBy('name', SORT_NATURAL | SORT_FLAG_CASE)
            ->values();

        return response()->json($options);
    }

    public function destroy(Lead $lead): JsonResponse
    {
        Log::info($lead);
        $this->service->delete($lead);

        return response()->json(null, 204);
    }


    public function export(Request $request)
    {
        $company = $request->user(); // ASSUMPTION: adjust to how you resolve tenant/company

        return Excel::download(
            new LeadsExport($company->id, $request->query()),
            'leads-' . now()->format('Y-m-d') . '.csv'
        );
    }

    public function import(Request $request)
    {
        $request->validate([
            'file' => 'required|file|mimes:csv,xlsx,xls|max:5120', // 5MB
        ]);

        $company = $request->user();

        $import = new LeadsImport($company->id);
        Excel::import($import, $request->file('file'));

        return response()->json([
            'imported' => $import->created->count(),
            'failed' => count($import->errors),
            'skipped' => count($import->skipped),
            'leads' => $import->created->values(),
            'errors' => $import->errors,
            'skipped_rows' => $import->skipped,
            'unassigned_warnings' => $import->unassignedWarnings,
            'created_sources' => $import->createdSources,
            'created_campaigns' => $import->createdCampaigns,
        ]);
    }
}
