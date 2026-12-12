<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Labour\DTOs\LabourTypeDTO;
use App\Modules\Company\Labour\Http\Requests\StoreLabourTypeRequest;
use App\Modules\Company\Labour\Http\Resources\LabourTypeResource;
use App\Modules\Company\Labour\Models\LabourType;
use App\Modules\Company\Labour\Services\LabourTypeService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class LabourTypeController
    extends Controller
{
    public function __construct(
        private readonly LabourTypeService $service
    ) {}

    public function index(
        Request $request
    ): AnonymousResourceCollection {

        return LabourTypeResource::collection(
            $this->service->list(
                $request->only([
                    'category',
                    'status',
                    'search',
                ])
            )
        );
    }

    public function store(
        StoreLabourTypeRequest $request
    ): JsonResponse {

        $labourType =
            $this->service->create(
                LabourTypeDTO::fromArray(
                    $request->validated()
                )
            );

        return (new LabourTypeResource(
            $labourType
        ))
            ->response()
            ->setStatusCode(201);
    }

    public function show(
        LabourType $labour_type
    ): LabourTypeResource {

        return new LabourTypeResource(
            $this->service->find(
                $labour_type->id
            )
        );
    }

    public function update(
        StoreLabourTypeRequest $request,
        LabourType $labour_type
    ): LabourTypeResource {

        $updated =
            $this->service->update(
                $labour_type->id,
                LabourTypeDTO::fromArray(
                    $request->validated()
                )
            );

        return new LabourTypeResource(
            $updated
        );
    }

    public function delete(
        LabourType $labour_type
    ): JsonResponse {

        $this->service->delete(
            $labour_type->id
        );

        return response()->json([
            'message' =>
                'Labour type deleted successfully.',
        ]);
    }

    public function restore(
        int $id
    ): LabourTypeResource {

        return new LabourTypeResource(
            $this->service->restore($id)
        );
    }
}
