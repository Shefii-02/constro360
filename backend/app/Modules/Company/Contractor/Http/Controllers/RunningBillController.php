<?php

declare(strict_types=1);

namespace App\Modules\Company\Contractor\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Contractor\DTOs\RunningBillDTO;
use App\Modules\Company\Contractor\Http\Requests\StoreRunningBillRequest;
use App\Modules\Company\Contractor\Http\Resources\RunningBillResource;
use App\Modules\Company\Contractor\Models\RunningBill;
use App\Modules\Company\Contractor\Services\RunningBillService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class RunningBillController extends Controller
{
    public function __construct(private readonly RunningBillService $service) {}

    public function store(StoreRunningBillRequest $request): JsonResponse
    {
        $bill = $this->service->submit(RunningBillDTO::fromArray($request->validated()));

        return (new RunningBillResource($bill))->response()->setStatusCode(201);
    }

    public function approve(Request $request, RunningBill $runningBill): RunningBillResource
    {
        $data = $request->validate([
            'amount_approved' => ['nullable', 'numeric', 'gt:0'],
            'retention_percent' => ['nullable', 'numeric', 'between:0,20'],
            'tds_percent' => ['nullable', 'numeric', 'between:0,20'],
            'other_deductions' => ['nullable', 'numeric', 'min:0'],
        ]);

        return new RunningBillResource($this->service->approve($runningBill, $data['amount_approved'] ?? null, $data));
    }

    public function markPaid(RunningBill $runningBill): RunningBillResource
    {
        return new RunningBillResource($this->service->markPaid($runningBill));
    }
}
