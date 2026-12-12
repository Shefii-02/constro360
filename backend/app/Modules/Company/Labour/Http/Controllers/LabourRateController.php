<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Labour\DTOs\LabourRateDTO;
use App\Modules\Company\Labour\Http\Requests\StoreLabourRateRequest;
use App\Modules\Company\Labour\Http\Resources\LabourRateResource;
use App\Modules\Company\Labour\Models\LabourRate;
use App\Modules\Company\Labour\Services\LabourRateService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class LabourRateController extends Controller
{
    public function __construct(
        private readonly LabourRateService $service
    ) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        return LabourRateResource::collection(
            $this->service->list(
                $request->only([
                    'labour_type_id',
                    'status',
                ])
            )
        );
    }

    public function store(
        StoreLabourRateRequest $request
    ): JsonResponse {
        $rate = $this->service->create(
            LabourRateDTO::fromArray(
                $request->validated()
            )
        );

        return (new LabourRateResource($rate))
            ->response()
            ->setStatusCode(201);
    }

    public function show(
        LabourRate $labourRate
    ): LabourRateResource {
        return new LabourRateResource(
            $this->service->find($labourRate->id)
        );
    }

    public function update(
        StoreLabourRateRequest $request,
        LabourRate $labourRate
    ): LabourRateResource {
        $rate = $this->service->update(
            $labourRate->id,
            $request->validated()
        );

        return new LabourRateResource($rate);
    }

    public function delete(
        LabourRate $labourRate
    ): JsonResponse {
        $this->service->delete(
            $labourRate->id
        );

        return response()->json([
            'message' => 'Labour rate deleted successfully.',
        ]);
    }
}
