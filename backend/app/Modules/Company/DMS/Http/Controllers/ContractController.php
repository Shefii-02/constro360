<?php

declare(strict_types=1);

namespace App\Modules\Company\DMS\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\DMS\DTOs\ContractDTO;
use App\Modules\Company\DMS\Http\Requests\StoreContractRequest;
use App\Modules\Company\DMS\Http\Resources\ContractResource;
use App\Modules\Company\DMS\Services\ContractService;
use Illuminate\Http\JsonResponse;

final class ContractController extends Controller
{
    public function __construct(private readonly ContractService $service) {}

    public function store(StoreContractRequest $request): JsonResponse
    {
        $contract = $this->service->create(ContractDTO::fromArray($request->validated()));

        return (new ContractResource($contract))->response()->setStatusCode(201);
    }
}
