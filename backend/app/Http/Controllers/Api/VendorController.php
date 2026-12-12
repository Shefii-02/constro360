<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Vendor;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class VendorController extends Controller
{
    public function index(Request $request)
    {
        $vendors = Vendor::query()
            ->when($request->search, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('code', 'like', "%{$search}%")
                        ->orWhere('name', 'like', "%{$search}%")
                        ->orWhere('contact_person', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%");
                });
            })
            ->when(
                $request->has('status'),
                fn ($query) => $query->where('status', $request->boolean('status'))
            )
            ->latest()
            ->paginate($request->integer('per_page', 20));

        return response()->json([
            'data' => $vendors,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:50', 'unique:vendors,code'],
            'name' => ['required', 'string', 'max:255'],
            'contact_person' => ['nullable', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'regex:'.\App\Support\Formats::PHONE],
            'alternate_phone' => ['nullable', 'string', 'max:30'],
            'gstin' => ['nullable', 'regex:'.\App\Support\Formats::GSTIN],
            'tax_number' => ['nullable', 'string', 'max:100'],
            'address' => ['nullable', 'string'],
            'status' => ['boolean'],
            'notes' => ['nullable', 'string'],
        ]);

        $vendor = Vendor::create($validated);

        return response()->json([
            'message' => 'Vendor created successfully.',
            'data' => $vendor,
        ], 201);
    }

    public function show(Vendor $vendor)
    {
        return response()->json([
            'data' => $vendor->load('materialRates.material'),
        ]);
    }

    public function update(Request $request, Vendor $vendor)
    {
        $validated = $request->validate([
            'code' => [
                'required',
                'string',
                'max:50',
                Rule::unique('vendors', 'code')
                    ->ignore($vendor->id),
            ],
            'name' => ['required', 'string', 'max:255'],
            'contact_person' => ['nullable', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'regex:'.\App\Support\Formats::PHONE],
            'alternate_phone' => ['nullable', 'string', 'max:30'],
            'gstin' => ['nullable', 'regex:'.\App\Support\Formats::GSTIN],
            'tax_number' => ['nullable', 'string', 'max:100'],
            'address' => ['nullable', 'string'],
            'status' => ['boolean'],
            'notes' => ['nullable', 'string'],
        ]);

        $vendor->update($validated);

        return response()->json([
            'message' => 'Vendor updated successfully.',
            'data' => $vendor->fresh(),
        ]);
    }

    public function destroy(Vendor $vendor)
    {
        $vendor->delete();

        return response()->json([
            'message' => 'Vendor deleted successfully.',
        ]);
    }
}
