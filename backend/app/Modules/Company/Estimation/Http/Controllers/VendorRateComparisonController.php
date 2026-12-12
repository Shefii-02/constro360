<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Estimation\Http\Requests\StoreVendorRateComparisonRequest;
use App\Modules\Company\Estimation\Models\BoqItem;
use App\Modules\Company\Estimation\Services\BoqService;
use Illuminate\Http\JsonResponse;

final class VendorRateComparisonController extends Controller
{
    public function __construct(private readonly BoqService $service) {}

    public function store(StoreVendorRateComparisonRequest $request, BoqItem $boqItem): JsonResponse
    {
        $this->service->attachVendorRateComparison(
            $boqItem->id,
            (int) $request->validated('vendor_id'),
            (float) $request->validated('quoted_rate'),
            $request->validated('quote_date')
        );

        return response()->json(['message' => 'Vendor rate comparison recorded.'], 201);
    }
}
