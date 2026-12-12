<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MaterialRate;
use Illuminate\Http\Request;

class MaterialRateController extends Controller
{
    public function index(Request $request)
    {
        return MaterialRate::query()
            ->with('material')
            ->when(
                $request->material_id,
                fn ($query, $id) => $query->where('material_id', $id)
            )
            ->latest('effective_from')
            ->paginate(20);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'material_id' => ['required', 'exists:materials,id'],
            'rate' => ['required', 'numeric', 'min:0'],
            'effective_from' => ['required', 'date'],
            'effective_to' => ['nullable', 'date', 'after_or_equal:effective_from'],
            'source' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string'],
            'status' => ['boolean'],
        ]);

        $rate = MaterialRate::create($validated);

        return response()->json([
            'message' => 'Material rate created successfully.',
            'data' => $rate->load('material'),
        ], 201);
    }

    public function show(MaterialRate $materialRate)
    {
        return $materialRate->load('material');
    }

    public function update(Request $request, MaterialRate $materialRate)
    {
        $validated = $request->validate([
            'material_id' => ['required', 'exists:materials,id'],
            'rate' => ['required', 'numeric', 'min:0'],
            'effective_from' => ['required', 'date'],
            'effective_to' => ['nullable', 'date', 'after_or_equal:effective_from'],
            'source' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string'],
            'status' => ['boolean'],
        ]);

        $materialRate->update($validated);

        return response()->json([
            'message' => 'Material rate updated successfully.',
            'data' => $materialRate->fresh()->load('material'),
        ]);
    }

    public function destroy(MaterialRate $materialRate)
    {
        $materialRate->delete();

        return response()->json([
            'message' => 'Material rate deleted successfully.',
        ]);
    }
}
