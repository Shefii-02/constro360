<?php

declare(strict_types=1);

namespace App\Modules\Company\ExecutiveBI\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\ExecutiveBI\Http\Requests\StoreAiAlertRequest;
use App\Modules\Company\ExecutiveBI\Models\AiAlert;
use App\Modules\Company\ExecutiveBI\Services\AiAlertService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class AiAlertController extends Controller
{
    public function __construct(private readonly AiAlertService $service) {}

    public function index(Request $request): JsonResponse
    {
        return response()->json($this->service->list($request->only(['project_id', 'severity', 'include_resolved'])));
    }

    public function store(StoreAiAlertRequest $request): JsonResponse
    {
        return response()->json($this->service->create($request->validated()), 201);
    }

    public function resolve(AiAlert $aiAlert): JsonResponse
    {
        return response()->json($this->service->resolve($aiAlert));
    }
}
