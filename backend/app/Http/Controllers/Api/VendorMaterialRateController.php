<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\VendorMaterialRate;
use Illuminate\Http\Request;

class VendorMaterialRateController extends Controller
{
    public function index(Request $request)
    {
        $rates = VendorMaterialRate::query()
            ->with(['vendor', 'material'])
            ->when(
                $request->vendor_id,
                fn ($query, $id) => $query->where('vendor_id', $id)
            )
            ->when(
                $request->material_id,
                fn ($query, $id) => $query->where('material_id', $id)
            )
            ->when($request->search, function ($query, $search) {
                $query->whereHas('vendor', function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%");
                })->orWhereHas('material', function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%");
                });
            })
            ->latest('effective_from')
            ->paginate($request->integer('per_page', 20));

        return response()->json([
            'data' => $rates,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'vendor_id' => ['required', 'exists:vendors,id'],
            'material_id' => ['required', 'exists:materials,id'],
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

        $rate = VendorMaterialRate::create($validated);

        return response()->json([
            'message' => 'Vendor material rate created successfully.',
            'data' => $rate->load(['vendor', 'material']),
        ], 201);
    }

    public function show(VendorMaterialRate $vendorMaterialRate)
    {
        return response()->json([
            'data' => $vendorMaterialRate->load([
                'vendor',
                'material',
            ]),
        ]);
    }

    public function update(
        Request $request,
        VendorMaterialRate $vendorMaterialRate
    ) {
        $validated = $request->validate([
            'vendor_id' => ['required', 'exists:vendors,id'],
            'material_id' => ['required', 'exists:materials,id'],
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

        $vendorMaterialRate->update($validated);

        return response()->json([
            'message' => 'Vendor material rate updated successfully.',
            'data' => $vendorMaterialRate
                ->fresh()
                ->load(['vendor', 'material']),
        ]);
    }

    public function destroy(VendorMaterialRate $vendorMaterialRate)
    {
        $vendorMaterialRate->delete();

        return response()->json([
            'message' => 'Vendor material rate deleted successfully.',
        ]);
    }

    public function compare(Request $request)
    {
        $validated = $request->validate([
            'material_id' => ['required', 'exists:materials,id'],
            'date' => ['nullable', 'date'],
        ]);

        $date = $validated['date'] ?? now()->toDateString();

        $rates = VendorMaterialRate::query()
            ->with([
                'vendor:id,code,name',
                'material:id,code,name,unit',
            ])
            ->where('material_id', $validated['material_id'])
            ->where('status', true)
            ->whereDate('effective_from', '<=', $date)
            ->where(function ($query) use ($date) {
                $query->whereNull('effective_to')
                    ->orWhereDate('effective_to', '>=', $date);
            })
            ->orderBy('rate')
            ->get();

        return response()->json([
            'material_id' => $validated['material_id'],
            'date' => $date,
            'data' => $rates,
        ]);
    }
}
