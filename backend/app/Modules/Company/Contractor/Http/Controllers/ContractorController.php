<?php

declare(strict_types=1);

namespace App\Modules\Company\Contractor\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Contractor\DTOs\ContractorDTO;
use App\Modules\Company\Contractor\Http\Requests\StoreContractorEvaluationRequest;
use App\Modules\Company\Contractor\Http\Requests\StoreContractorRequest;
use App\Modules\Company\Contractor\Http\Resources\ContractorResource;
use App\Modules\Company\Contractor\Models\Contractor;
use App\Modules\Company\Contractor\Services\ContractorEvaluationService;
use App\Modules\Company\Contractor\Services\ContractorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class ContractorController extends Controller
{
    public function __construct(
        private readonly ContractorService $service,
        private readonly ContractorEvaluationService $evaluationService,
    ) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        return ContractorResource::collection($this->service->list($request->only(['trade_type', 'status', 'search'])));
    }

    public function store(StoreContractorRequest $request): JsonResponse
    {
        $contractor = $this->service->register(ContractorDTO::fromArray($request->validated()));

        return (new ContractorResource($contractor))->response()->setStatusCode(201);
    }

    public function show(Contractor $contractor): ContractorResource
    {
        return new ContractorResource($this->service->find($contractor->id));
    }

    public function storeEvaluation(StoreContractorEvaluationRequest $request, Contractor $contractor): JsonResponse
    {
        $evaluation = $this->evaluationService->record($contractor, $request->validated(), $request->user());

        return response()->json($evaluation, 201);
    }
}
