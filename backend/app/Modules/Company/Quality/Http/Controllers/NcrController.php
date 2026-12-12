<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Quality\DTOs\CorrectiveActionDTO;
use App\Modules\Company\Quality\Http\Requests\StoreCorrectiveActionRequest;
use App\Modules\Company\Quality\Http\Resources\NcrResource;
use App\Modules\Company\Quality\Models\CorrectiveAction;
use App\Modules\Company\Quality\Models\Ncr;
use App\Modules\Company\Quality\Services\CorrectiveActionService;
use Illuminate\Http\JsonResponse;

final class NcrController extends Controller
{
    public function __construct(private readonly CorrectiveActionService $service) {}

    public function show(Ncr $ncr): NcrResource
    {
        return new NcrResource($ncr->load('correctiveActions'));
    }

    public function storeCorrectiveAction(StoreCorrectiveActionRequest $request, Ncr $ncr): JsonResponse
    {
        $action = $this->service->assign($ncr, CorrectiveActionDTO::fromArray($request->validated()));

        return response()->json($action, 201);
    }

    public function completeCorrectiveAction(CorrectiveAction $correctiveAction): JsonResponse
    {
        return response()->json($this->service->complete($correctiveAction));
    }
}
