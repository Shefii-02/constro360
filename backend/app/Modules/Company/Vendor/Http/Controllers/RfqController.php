<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Vendor\DTOs\QuotationDTO;
use App\Modules\Company\Vendor\DTOs\RfqDTO;
use App\Modules\Company\Vendor\Http\Requests\StoreQuotationRequest;
use App\Modules\Company\Vendor\Http\Requests\StoreRfqRequest;
use App\Modules\Company\Vendor\Http\Resources\RfqResource;
use App\Modules\Company\Vendor\Models\Quotation;
use App\Modules\Company\Vendor\Models\Rfq;
use App\Modules\Company\Vendor\Services\RfqService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class RfqController extends Controller
{
    public function __construct(private readonly RfqService $service) {}

    public function store(StoreRfqRequest $request): JsonResponse
    {
        $rfq = $this->service->create(RfqDTO::fromArray($request->validated()));

        return (new RfqResource($rfq))->response()->setStatusCode(201);
    }

    public function storeQuotation(StoreQuotationRequest $request, Rfq $rfq): JsonResponse
    {
        $quotation = $this->service->submitQuotation($rfq, QuotationDTO::fromArray($request->validated()));

        return response()->json($quotation, 201);
    }

    public function award(Rfq $rfq, Quotation $quotation): RfqResource
    {
        return new RfqResource($this->service->award($rfq, $quotation));
    }
}
