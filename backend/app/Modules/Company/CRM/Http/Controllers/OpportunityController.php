<?php
namespace App\Modules\Company\CRM\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\CRM\Models\Opportunity;
use Illuminate\Http\Request;

class OpportunityController extends Controller
{
    public function index(Request $request)
    {
        $query = Opportunity::query()->with(['client:id,name,company_name', 'lead:id,lead_code,name', 'assignedTo:id,name']);

        if ($request->filled('lead_id')) {
            $query->where('lead_id', $request->integer('lead_id'));
        }
        if ($request->filled('client_id')) {
            $query->where('client_id', $request->integer('client_id'));
        }
        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }

        return response()->json($query->orderByDesc('id')->paginate($request->integer('per_page', 20)));
    }

    public function show(Opportunity $opportunity)
    {
        return response()->json($opportunity->load(['client', 'lead', 'assignedTo']));
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'client_id' => ['nullable', 'exists:clients,id'],
            'lead_id' => ['nullable', 'exists:leads,id'],
            'title' => ['required', 'string', 'max:255'],
            'project_type' => ['nullable', 'string', 'max:255'],
            'location' => ['nullable', 'string', 'max:255'],
            'estimated_area' => ['nullable', 'numeric'],
            'estimated_value' => ['nullable', 'numeric'],
            'expected_start_date' => ['nullable', 'date'],
            'stage' => ['nullable', 'string', 'max:255'],
            'probability' => ['nullable', 'integer', 'min:0', 'max:100'],
            'assigned_to' => ['nullable', 'exists:users,id'],
            'notes' => ['nullable', 'string'],
        ]);

        if (empty($data['client_id']) && empty($data['lead_id'])) {
            return response()->json(['message' => 'Provide at least a client or a lead for this opportunity.'], 422);
        }

        // NOTE: max(id)+1 numbering is a simple placeholder — race-prone
        // under concurrent creates. Swap for a DB sequence or a locked
        // counter row if you expect opportunities to be created in parallel.
        $data['opportunity_number'] = 'OPP-' . str_pad((string) (Opportunity::withTrashed()->max('id') + 1), 5, '0', STR_PAD_LEFT);
        $data['status'] = 'open';

        $opportunity = Opportunity::create($data);

        return response()->json($opportunity->load(['client', 'lead', 'assignedTo']), 201);
    }

    public function update(Request $request, Opportunity $opportunity)
    {
        $data = $request->validate([
            'title' => ['sometimes', 'string', 'max:255'],
            'project_type' => ['nullable', 'string', 'max:255'],
            'location' => ['nullable', 'string', 'max:255'],
            'estimated_area' => ['nullable', 'numeric'],
            'estimated_value' => ['nullable', 'numeric'],
            'expected_start_date' => ['nullable', 'date'],
            'status' => ['sometimes', 'in:open,won,lost'],
            'stage' => ['nullable', 'string', 'max:255'],
            'probability' => ['nullable', 'integer', 'min:0', 'max:100'],
            'assigned_to' => ['nullable', 'exists:users,id'],
            'notes' => ['nullable', 'string'],
        ]);

        $opportunity->update($data);

        return response()->json($opportunity->load(['client', 'lead', 'assignedTo']));
    }

    public function destroy(Opportunity $opportunity)
    {
        $opportunity->delete();

        return response()->json(null, 204);
    }
}
