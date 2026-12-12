<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Equipment\DTOs\EquipmentAssetDTO;
use App\Modules\Company\Equipment\Http\Requests\StoreEquipmentRequest;
use App\Modules\Company\Equipment\Http\Resources\EquipmentAssetResource;
use App\Modules\Company\Equipment\Models\EquipmentAsset;
use App\Modules\Company\Equipment\Services\EquipmentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class EquipmentController extends Controller
{
    public function __construct(private readonly EquipmentService $service) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        return EquipmentAssetResource::collection($this->service->list($request->only(['status', 'category'])));
    }

    public function store(StoreEquipmentRequest $request): JsonResponse
    {
        $asset = $this->service->register(EquipmentAssetDTO::fromArray($request->validated()));

        return (new EquipmentAssetResource($asset))->response()->setStatusCode(201);
    }

    public function show(EquipmentAsset $equipmentAsset): EquipmentAssetResource
    {
        return new EquipmentAssetResource($this->service->find($equipmentAsset->id));
    }

    public function update(
        StoreEquipmentRequest $request,
        EquipmentAsset $equipmentAsset
    ): JsonResponse {
        $asset = $this->service->update(
            $equipmentAsset->id,
            EquipmentAssetDTO::fromArray(
                $request->validated()
            )
        );

        return (new EquipmentAssetResource($asset))
            ->response()
            ->setStatusCode(200);
    }

    public function setMaintenance(EquipmentAsset $equipmentAsset,Request $request): EquipmentAssetResource
    {
        return new EquipmentAssetResource($this->service->setMaintenance($equipmentAsset,$request));
    }

    public function destroy(EquipmentAsset $equipmentAsset): JsonResponse
    {
        if ($equipmentAsset->currentAssignment()) {
            return response()->json([
                'message' => 'This equipment is currently assigned. Release the assignment before deleting it.',
            ], 422);
        }

        $equipmentAsset->delete();

        return response()->json(null, 204);
    }
}
