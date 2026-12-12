<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\CRM\Models\Campaign;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class CampaignController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        if ($request->query()) {
            $campaigns = Campaign::query()
                ->withCount('leads')
                ->when($request->query('search'), fn ($q, $search) => $q->where('name', 'like', "%{$search}%"))
                ->when($request->query('status'), fn ($q, $status) => $q->where('status', $status))
                ->orderBy('name')
                ->paginate((int) $request->query('per_page', 20));

            return response()->json($campaigns);
        }

        return response()->json(
            Campaign::query()->whereIn('status', ['planned', 'active'])->orderBy('name')->get(['id', 'name', 'status'])
        );
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'channel' => ['required', 'in:social,referral,cold_call,website,exhibition,other'],
            'start_date' => ['required', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
            'budget' => ['nullable', 'numeric', 'min:0'],
        ]);
        $data['created_by'] = $request->user()->id;

        $campaign = Campaign::query()->create($data);

        return response()->json($campaign, 201);
    }

    public function show(Request $request, Campaign $campaign): JsonResponse
    {
        $campaign->loadCount('leads');
        $leads = $campaign->leads()
            ->with(['source', 'campaign', 'assignedTo'])
            ->when($request->query('search'), fn ($q, $search) => $q->where(function ($q2) use ($search) {
                $q2->where('name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('lead_code', 'like', "%{$search}%");
            }))
            ->when($request->query('status'), fn ($q, $status) => $q->where('status', $status))
            ->latest('id')
            ->paginate((int) $request->query('per_page', 20));

        return response()->json([
            'campaign' => $campaign,
            'leads' => $leads,
        ]);
    }

    public function update(Request $request, Campaign $campaign): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'channel' => ['required', 'in:social,referral,cold_call,website,exhibition,other'],
            'start_date' => ['required', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
            'budget' => ['nullable', 'numeric', 'min:0'],
            'status' => ['required', 'in:planned,active,completed'],
        ]);

        $campaign->update($data);

        return response()->json($campaign->fresh()->loadCount('leads'));
    }

    public function destroy(Campaign $campaign): JsonResponse
    {
        $campaign->delete();

        return response()->json(null, 204);
    }
}
