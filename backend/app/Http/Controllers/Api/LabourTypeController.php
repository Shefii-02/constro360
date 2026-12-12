<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\LabourType;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class LabourTypeController extends Controller
{
    public function index(Request $request)
    {
        $labourTypes = LabourType::query()
            ->when($request->search, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('code', 'like', "%{$search}%")
                        ->orWhere('name', 'like', "%{$search}%")
                        ->orWhere('category', 'like', "%{$search}%");
                });
            })
            ->when(
                $request->has('status'),
                fn ($query) => $query->where('status', $request->boolean('status'))
            )
            ->latest()
            ->paginate($request->integer('per_page', 20));

        return response()->json([
            'data' => $labourTypes,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:50', 'unique:labour_types,code'],
            'name' => ['required', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:100'],
            'unit' => ['required', 'string', 'max:30'],
            'description' => ['nullable', 'string'],
            'status' => ['boolean'],
        ]);

        $labourType = LabourType::create($validated);

        return response()->json([
            'message' => 'Labour type created successfully.',
            'data' => $labourType,
        ], 201);
    }

    public function show(LabourType $labourType)
    {
        return response()->json([
            'data' => $labourType->load('rates'),
        ]);
    }

    public function update(Request $request, LabourType $labourType)
    {
        $validated = $request->validate([
            'code' => [
                'required',
                'string',
                'max:50',
                Rule::unique('labour_types', 'code')
                    ->ignore($labourType->id),
            ],
            'name' => ['required', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:100'],
            'unit' => ['required', 'string', 'max:30'],
            'description' => ['nullable', 'string'],
            'status' => ['boolean'],
        ]);

        $labourType->update($validated);

        return response()->json([
            'message' => 'Labour type updated successfully.',
            'data' => $labourType->fresh(),
        ]);
    }

    public function destroy(LabourType $labourType)
    {
        $labourType->delete();

        return response()->json([
            'message' => 'Labour type deleted successfully.',
        ]);
    }
}
