<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\CRM\Http\Requests\StoreLeadActivityRequest;
use App\Modules\Company\CRM\Http\Resources\LeadActivityResource;
use App\Modules\Company\CRM\Models\Lead;
use App\Modules\Company\CRM\Models\LeadActivity;
use App\Modules\Company\CRM\Services\LeadActivityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class LeadActivityController extends Controller
{
    public function __construct(private readonly LeadActivityService $service) {}

    public function index(Lead $lead)
    {
        // ASSUMPTION: Lead::activities() is a hasMany(LeadActivity::class) —
        // it likely already exists since lead_activities predates this change.
        return response()->json($lead->activities()->orderByDesc('activity_at')->orderByDesc('id')->get());
    }


    // public function store(StoreLeadActivityRequest $request, Lead $lead): JsonResponse
    // {
    //     $activity = $this->service->log($lead, $request->validated(), $request->user());

    //     return (new LeadActivityResource($activity))->response()->setStatusCode(201);
    // }

    public function store(Request $request, Lead $lead)
    {
        $data = $this->validated($request);

        if ($request->hasFile('attachment')) {
            $data['attachment_path'] = $request->file('attachment')->store('lead-activities', 'public');
        }

        $data['created_by'] = $request->user()?->id;

        $activity = $lead->activities()->create($data);

        return response()->json($activity, 201);
    }

    public function update(Request $request, Lead $lead, LeadActivity $activity)
    {
        $data = $this->validated($request, true);

        if ($request->hasFile('attachment')) {
            $data['attachment_path'] = $request->file('attachment')->store('lead-activities', 'public');
        }

        $activity->update($data);

        return response()->json($activity);
    }

    public function destroy(Lead $lead, LeadActivity $activity)
    {
        $activity->delete();

        return response()->json(null, 204);
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $req = $partial ? 'sometimes' : 'required';

        return $request->validate([
            'type' => [$req, 'in:call,whatsapp,email,meeting,site_visit,note,followup,reminder'],
            'subject' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'activity_at' => ['nullable', 'date'],
            'next_follow_up_at' => ['nullable', 'date'],
            'outcome' => ['nullable', 'in:connected,no_answer,rescheduled,completed,interested,not_interested,follow_up_required'],
            'assigned_to' => ['nullable', 'exists:users,id'],
            'priority' => ['nullable', 'in:low,medium,high'],
            'attachment' => ['nullable', 'file', 'max:10240'],
        ]);
    }
}
