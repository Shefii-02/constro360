<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Labour\DTOs\WageDTO;
use App\Modules\Company\Labour\Http\Requests\StoreWageRequest;
use App\Modules\Company\Labour\Http\Resources\WageResource;
use App\Modules\Company\Labour\Models\Wage;
use App\Modules\Company\Labour\Services\WageService;
use Illuminate\Http\JsonResponse;

final class WageController extends Controller
{
    public function __construct(private readonly WageService $service) {}

    public function store(StoreWageRequest $request): JsonResponse
    {
        $wage = $this->service->record(WageDTO::fromArray($request->validated()));

        return (new WageResource($wage))->response()->setStatusCode(201);
    }

    public function markPaid(Wage $wage): WageResource
    {
        return new WageResource($this->service->markPaid($wage));
    }
}
