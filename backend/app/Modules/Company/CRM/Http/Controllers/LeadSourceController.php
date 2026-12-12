<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\CRM\Models\LeadSource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class LeadSourceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        if ($request->query()) {
            $sources = LeadSource::query()
                ->withCount('leads')
                ->when($request->query('search'), fn ($q, $search) => $q->where('name', 'like', "%{$search}%"))
                ->when($request->has('is_active'), fn ($q) => $q->where('is_active', filter_var($request->query('is_active'), FILTER_VALIDATE_BOOL)))
                ->orderBy('name')
                ->paginate((int) $request->query('per_page', 20));

            return response()->json($sources);
        }

        return response()->json(
            LeadSource::query()->where('is_active', true)->orderBy('name')->get(['id', 'name'])
        );
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:100', 'unique:lead_sources,name']]);
        $source = LeadSource::query()->create($data);

        return response()->json($source, 201);
    }

    public function show(Request $request, LeadSource $source): JsonResponse
    {
        $source->loadCount('leads');
        $leads = $source->leads()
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
            'source' => $source,
            'leads' => $leads,
        ]);
    }

    public function update(Request $request, LeadSource $source): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100', 'unique:lead_sources,name,' . $source->id],
            'is_active' => ['required', 'boolean'],
        ]);

        $source->update($data);

        return response()->json($source->fresh()->loadCount('leads'));
    }

    public function destroy(LeadSource $source): JsonResponse
    {
        $source->delete();

        return response()->json(null, 204);
    }
}
