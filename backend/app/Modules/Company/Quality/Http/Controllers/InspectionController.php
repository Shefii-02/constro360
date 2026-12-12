<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Quality\DTOs\InspectionDTO;
use App\Modules\Company\Quality\Http\Requests\CompleteInspectionRequest;
use App\Modules\Company\Quality\Http\Requests\StoreInspectionRequest;
use App\Modules\Company\Quality\Http\Resources\InspectionResource;
use App\Modules\Company\Quality\Models\Inspection;
use App\Modules\Company\Quality\Services\InspectionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class InspectionController extends Controller
{
    public function __construct(private readonly InspectionService $service) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        return InspectionResource::collection($this->service->list($request->only(['project_id', 'type', 'status'])));
    }

    public function store(StoreInspectionRequest $request): JsonResponse
    {
        $inspection = $this->service->schedule(InspectionDTO::fromArray($request->validated()));

        return (new InspectionResource($inspection))->response()->setStatusCode(201);
    }

    public function show(Inspection $inspection): InspectionResource
    {
        return new InspectionResource($this->service->find($inspection->id));
    }

    public function complete(CompleteInspectionRequest $request, Inspection $inspection): InspectionResource
    {
        $updated = $this->service->completeWithResults($inspection, $request->validated('items'), $request->user());

        return new InspectionResource($updated);
    }
}
