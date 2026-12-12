<?php

declare(strict_types=1);

namespace App\Modules\Company\Inventory\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Inventory\DTOs\MaterialTransferDTO;
use App\Modules\Company\Inventory\Http\Requests\StoreMaterialTransferRequest;
use App\Modules\Company\Inventory\Services\MaterialTransferService;
use Illuminate\Http\JsonResponse;

final class MaterialTransferController extends Controller
{
    public function __construct(private readonly MaterialTransferService $service) {}

    public function store(StoreMaterialTransferRequest $request): JsonResponse
    {
        $transfer = $this->service->transfer(MaterialTransferDTO::fromArray($request->validated()), $request->user());

        return response()->json($transfer, 201);
    }
}
