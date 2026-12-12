<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\EquipmentRate;
use Illuminate\Http\Request;

class EquipmentRateController extends Controller
{
    public function index(Request $request)
    {
        $rates = EquipmentRate::query()
            ->with('equipment')
            ->when(
                $request->equipment_id,
                fn ($query, $id) => $query->where('equipment_id', $id)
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
            'equipment_id' => ['required', 'exists:equipment,id'],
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

        $rate = EquipmentRate::create($validated);

        return response()->json([
            'message' => 'Equipment rate created successfully.',
            'data' => $rate->load('equipment'),
        ], 201);
    }

    public function show(EquipmentRate $equipmentRate)
    {
        return response()->json([
            'data' => $equipmentRate->load('equipment'),
        ]);
    }

    public function update(Request $request, EquipmentRate $equipmentRate)
    {
        $validated = $request->validate([
            'equipment_id' => ['required', 'exists:equipment,id'],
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

        $equipmentRate->update($validated);

        return response()->json([
            'message' => 'Equipment rate updated successfully.',
            'data' => $equipmentRate->fresh()->load('equipment'),
        ]);
    }

    public function destroy(EquipmentRate $equipmentRate)
    {
        $equipmentRate->delete();

        return response()->json([
            'message' => 'Equipment rate deleted successfully.',
        ]);
    }
}
