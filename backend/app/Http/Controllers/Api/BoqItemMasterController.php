<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BoqItemMaster;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class BoqItemMasterController extends Controller
{
    public function index(Request $request)
    {
        $items = BoqItemMaster::query()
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
            'data' => $items,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:50', 'unique:boq_item_masters,code'],
            'name' => ['required', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:100'],
            'description' => ['nullable', 'string'],
            'unit' => ['required', 'string', 'max:30'],
            'default_specification' => ['nullable', 'string'],
            'status' => ['boolean'],
        ]);

        $item = BoqItemMaster::create($validated);

        return response()->json([
            'message' => 'BOQ item created successfully.',
            'data' => $item,
        ], 201);
    }

    public function show(BoqItemMaster $boqItemMaster)
    {
        return response()->json([
            'data' => $boqItemMaster,
        ]);
    }

    public function update(Request $request, BoqItemMaster $boqItemMaster)
    {
        $validated = $request->validate([
            'code' => [
                'required',
                'string',
                'max:50',
                Rule::unique('boq_item_masters', 'code')
                    ->ignore($boqItemMaster->id),
            ],
            'name' => ['required', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:100'],
            'description' => ['nullable', 'string'],
            'unit' => ['required', 'string', 'max:30'],
            'default_specification' => ['nullable', 'string'],
            'status' => ['boolean'],
        ]);

        $boqItemMaster->update($validated);

        return response()->json([
            'message' => 'BOQ item updated successfully.',
            'data' => $boqItemMaster->fresh(),
        ]);
    }

    public function destroy(BoqItemMaster $boqItemMaster)
    {
        $boqItemMaster->delete();

        return response()->json([
            'message' => 'BOQ item deleted successfully.',
        ]);
    }
}
