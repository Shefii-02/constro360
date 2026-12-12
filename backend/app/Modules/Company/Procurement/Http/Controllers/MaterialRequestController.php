<?php

declare(strict_types=1);

namespace App\Modules\Company\Procurement\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Procurement\DTOs\MaterialRequestDTO;
use App\Modules\Company\Procurement\Http\Requests\StoreMaterialRequestRequest;
use App\Modules\Company\Procurement\Models\MaterialRequest;
use App\Modules\Company\Procurement\Services\MaterialRequestService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class MaterialRequestController extends Controller
{
    public function __construct(private readonly MaterialRequestService $service) {}

    public function store(StoreMaterialRequestRequest $request): JsonResponse
    {
        $mr = $this->service->create(MaterialRequestDTO::fromArray($request->validated()), $request->user());

        return response()->json($mr, 201);
    }

    public function updateStatus(Request $request, MaterialRequest $materialRequest): JsonResponse
    {
        $data = $request->validate(['status' => ['required', 'in:approved,rejected,fulfilled']]);

        return response()->json($this->service->updateStatus($materialRequest, $data['status']));
    }
}
