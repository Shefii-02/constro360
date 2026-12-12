<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\LabourRate;
use Illuminate\Http\Request;

class LabourRateController extends Controller
{
    public function index(Request $request)
    {
        $rates = LabourRate::query()
            ->with('labourType')
            ->when(
                $request->labour_type_id,
                fn ($query, $id) => $query->where('labour_type_id', $id)
            )
            ->latest('effective_from')
            ->paginate($request->integer('per_page', 20));

        return response()->json([
            'data' => $rates,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'labour_type_id' => ['required', 'exists:labour_types,id'],
            'rate' => ['required', 'numeric', 'min:0'],
            'effective_from' => ['required', 'date'],
            'effective_to' => [
                'nullable',
                'date',
                'after_or_equal:effective_from',
            ],
            'source' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string'],
            'status' => ['boolean'],
        ]);

        $rate = LabourRate::create($validated);

        return response()->json([
            'message' => 'Labour rate created successfully.',
            'data' => $rate->load('labourType'),
        ], 201);
    }

    public function show(LabourRate $labourRate)
    {
        return response()->json([
            'data' => $labourRate->load('labourType'),
        ]);
    }

    public function update(Request $request, LabourRate $labourRate)
    {
        $validated = $request->validate([
            'labour_type_id' => ['required', 'exists:labour_types,id'],
            'rate' => ['required', 'numeric', 'min:0'],
            'effective_from' => ['required', 'date'],
            'effective_to' => [
                'nullable',
                'date',
                'after_or_equal:effective_from',
            ],
            'source' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string'],
            'status' => ['boolean'],
        ]);

        $labourRate->update($validated);

        return response()->json([
            'message' => 'Labour rate updated successfully.',
            'data' => $labourRate->fresh()->load('labourType'),
        ]);
    }

    public function destroy(LabourRate $labourRate)
    {
        $labourRate->delete();

        return response()->json([
            'message' => 'Labour rate deleted successfully.',
        ]);
    }
}
