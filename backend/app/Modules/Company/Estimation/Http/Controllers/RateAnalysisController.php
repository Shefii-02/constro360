<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Estimation\Http\Requests\StoreRateAnalysisRequest;
use App\Modules\Company\Estimation\Models\BoqItem;
use App\Modules\Company\Estimation\Services\BoqService;
use Illuminate\Http\JsonResponse;

final class RateAnalysisController extends Controller
{
    public function __construct(private readonly BoqService $service) {}

    public function store(StoreRateAnalysisRequest $request, BoqItem $boqItem): JsonResponse
    {
        $this->service->attachRateAnalysis(
            $boqItem->id,
            $request->validated('analysis_details'),
            $request->validated('effective_date')
        );

        return response()->json(['message' => 'Rate analysis recorded.'], 201);
    }
}
