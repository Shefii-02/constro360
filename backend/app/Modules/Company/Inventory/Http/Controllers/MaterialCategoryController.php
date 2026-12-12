<?php

namespace App\Modules\Company\Inventory\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Inventory\Http\Requests\ReorderMaterialCategoriesRequest;
use App\Modules\Company\Inventory\Http\Requests\StoreMaterialCategoryRequest;
use App\Modules\Company\Inventory\Http\Requests\UpdateMaterialCategoryRequest;
use App\Modules\Company\Inventory\Http\Resources\MaterialCategoryResource;
use App\Modules\Company\Inventory\Models\MaterialCategory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MaterialCategoryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = MaterialCategory::query()
            ->orderBy('sort_order');

        if ($search = $request->query('search')) {
            $query->where('name', 'like', "%{$search}%");
        }

        $perPage = (int) $request->query('per_page', 15);
        $categories = $query->paginate($perPage);

        return response()->json([
            'data' => MaterialCategoryResource::collection($categories->items()),
            'meta' => [
                'current_page' => $categories->currentPage(),
                'last_page' => $categories->lastPage(),
                'per_page' => $categories->perPage(),
                'total' => $categories->total(),
            ],
        ]);
    }

    public function show(Request $request, MaterialCategory $materialCategory): MaterialCategoryResource
    {
        $this->authorize('view', $materialCategory);

        return new MaterialCategoryResource($materialCategory);
    }

    public function store(StoreMaterialCategoryRequest $request): JsonResponse
    {
        $category = MaterialCategory::create([
            ...$request->validated()
        ]);

        return (new MaterialCategoryResource($category))
            ->response()
            ->setStatusCode(201);
    }

    public function update(UpdateMaterialCategoryRequest $request, MaterialCategory $materialCategory): MaterialCategoryResource
    {
        $materialCategory->update($request->validated());

        return new MaterialCategoryResource($materialCategory);
    }

    public function destroy(Request $request, MaterialCategory $materialCategory): JsonResponse
    {
        $this->authorize('delete', $materialCategory);

        $materialCategory->delete();

        return response()->json(null, 204);
    }

    public function restore(Request $request, int $id): MaterialCategoryResource
    {
        $category = MaterialCategory::withTrashed()
            ->findOrFail($id);

        // $this->authorize('restore', $category);

        $category->restore();

        return new MaterialCategoryResource($category);
    }

    public function reorder(ReorderMaterialCategoriesRequest $request): JsonResponse
    {


        DB::transaction(function () use ($request) {
            foreach ($request->validated()['items'] as $item) {
                MaterialCategory::where('id', $item['id'])
                    ->update(['sort_order' => $item['sort_order']]);
            }
        });

        return response()->json(['message' => 'Order updated.']);
    }
}
