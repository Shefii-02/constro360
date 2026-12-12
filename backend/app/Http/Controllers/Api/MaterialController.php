<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Material;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class MaterialController extends Controller
{
    public function index()
    {
        return Material::query()
            ->latest()
            ->paginate(20);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:50', 'unique:materials,code'],
            'name' => ['required', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:100'],
            'unit' => ['required', 'string', 'max:30'],
            'description' => ['nullable', 'string'],
            'status' => ['boolean'],
        ]);

        $material = Material::create($validated);

        return response()->json([
            'message' => 'Material created successfully.',
            'data' => $material,
        ], 201);
    }

    public function show(Material $material)
    {
        return response()->json([
            'data' => $material,
        ]);
    }

    public function update(Request $request, Material $material)
    {
        $validated = $request->validate([
            'code' => [
                'required',
                'string',
                'max:50',
                Rule::unique('materials', 'code')
                    ->ignore($material->id),
            ],
            'name' => ['required', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:100'],
            'unit' => ['required', 'string', 'max:30'],
            'description' => ['nullable', 'string'],
            'status' => ['boolean'],
        ]);

        $material->update($validated);

        return response()->json([
            'message' => 'Material updated successfully.',
            'data' => $material->fresh(),
        ]);
    }

    public function destroy(Material $material)
    {
        $material->delete();

        return response()->json([
            'message' => 'Material deleted successfully.',
        ]);
    }
}
