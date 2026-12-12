<?php

declare(strict_types=1);

namespace App\Modules\Company\Finance\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Finance\DTOs\InvoiceDTO;
use App\Modules\Company\Finance\DTOs\PaymentDTO;
use App\Modules\Company\Finance\Http\Requests\StoreInvoiceRequest;
use App\Modules\Company\Finance\Http\Requests\StorePaymentRequest;
use App\Modules\Company\Finance\Http\Resources\InvoiceResource;
use App\Modules\Company\Finance\Models\Invoice;
use App\Modules\Company\Finance\Services\InvoiceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class InvoiceController extends Controller
{
    public function __construct(private readonly InvoiceService $service) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        return InvoiceResource::collection($this->service->list($request->only(['project_id', 'client_id', 'status', 'search'])));
    }

    public function store(StoreInvoiceRequest $request): JsonResponse
    {
        $invoice = $this->service->create(InvoiceDTO::fromArray($request->validated()));

        return (new InvoiceResource($invoice))->response()->setStatusCode(201);
    }

    public function storeTaxInvoice(Request $request): JsonResponse
    {
        $data = $request->validate([
            'project_id' => ['required', 'integer', 'exists:projects,id'],
            'client_id' => ['required', 'integer', 'exists:clients,id'],
            'invoice_date' => ['nullable', 'date'],
            'due_date' => ['nullable', 'date', 'after_or_equal:invoice_date'],
            'place_of_supply' => ['nullable', 'digits:2'],
            'exempt' => ['nullable', 'boolean'],
            'retention_amount' => ['nullable', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.description' => ['required', 'string', 'max:500'],
            'items.*.hsn_sac' => ['nullable', 'string', 'max:10'],
            'items.*.quantity' => ['required', 'numeric', 'gt:0'],
            'items.*.unit' => ['nullable', 'string', 'max:20'],
            'items.*.rate' => ['required', 'numeric', 'min:0'],
            'items.*.gst_rate' => ['nullable', 'numeric', 'in:0,5,12,18,28'],
        ]);
        $items = $data['items'];
        unset($data['items']);

        return (new InvoiceResource($this->service->createTaxInvoice($data, $items)))->response()->setStatusCode(201);
    }

    public function destroy(Invoice $invoice): JsonResponse
    {
        if ($invoice->status !== 'draft' || $invoice->payments()->exists()) {
            return response()->json([
                'message' => 'Only draft invoices without payments can be deleted.',
            ], 422);
        }

        $invoice->delete();

        return response()->json(null, 204);
    }

    public function show(Invoice $invoice): InvoiceResource
    {
        return new InvoiceResource($this->service->find($invoice->id));
    }

    public function send(Invoice $invoice): InvoiceResource
    {
        return new InvoiceResource($this->service->send($invoice));
    }

    public function storePayment(StorePaymentRequest $request, Invoice $invoice): InvoiceResource
    {
        $updated = $this->service->recordPayment($invoice, PaymentDTO::fromArray($request->validated()));

        return new InvoiceResource($updated);
    }
}
