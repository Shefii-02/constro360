<?php

declare(strict_types=1);

namespace App\Modules\Company\Inventory\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Inventory\DTOs\MaterialDTO;
use App\Modules\Company\Inventory\Http\Requests\StoreMaterialRequest;
use App\Modules\Company\Inventory\Http\Resources\MaterialResource;
use App\Modules\Company\Inventory\Models\MaterialMaster;
use App\Modules\Company\Inventory\Services\MaterialService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class MaterialController extends Controller
{
    public function __construct(
        private readonly MaterialService $service
    ) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        return MaterialResource::collection(
            $this->service->list(
                $request->only([
                    'category_id',
                    'search',
                ])
            )
        );
    }

    public function store(StoreMaterialRequest $request): JsonResponse
    {
        $material = $this->service->create(
            MaterialDTO::fromArray($request->validated())
        );

        return (new MaterialResource($material))
            ->response()
            ->setStatusCode(201);
    }

    public function show(MaterialMaster $materialMaster): MaterialResource
    {
        return new MaterialResource(
            $this->service->find($materialMaster->id)
        );
    }

    public function update(
        StoreMaterialRequest $request,
        MaterialMaster $materialMaster
    ): MaterialResource {
        $material = $this->service->update(
            $materialMaster->id,
            $request->validated()
        );

        return new MaterialResource($material);
    }

    public function destroy(MaterialMaster $materialMaster): JsonResponse
    {
        $this->service->delete($materialMaster->id);

        return response()->json([
            'message' => 'Material deleted successfully.',
        ]);
    }

    public function restore(Request $request, int $id): MaterialResource
    {
        $category = MaterialMaster::withTrashed()
            ->findOrFail($id);

        // $this->authorize('restore', $category);

        $category->restore();

        return new MaterialResource($category);
    }
}
