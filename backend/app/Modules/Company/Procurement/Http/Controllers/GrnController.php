<?php

declare(strict_types=1);

namespace App\Modules\Company\Procurement\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Procurement\DTOs\GrnDTO;
use App\Modules\Company\Procurement\Http\Requests\StoreGrnRequest;
use App\Modules\Company\Procurement\Http\Resources\GrnResource;
use App\Modules\Company\Procurement\Services\GrnService;
use Illuminate\Http\JsonResponse;

final class GrnController extends Controller
{
    public function __construct(private readonly GrnService $service) {}

    public function show(\App\Modules\Company\Procurement\Models\GoodsReceiptNote $grn): JsonResponse
    {
        $grn->load(['items.poItem', 'purchaseOrder.vendor:id,name', 'receivedBy:id,name']);

        return response()->json(['data' => [
            'id' => $grn->id,
            'grn_number' => $grn->grn_number,
            'po_id' => $grn->po_id,
            'po_number' => $grn->purchaseOrder?->po_number,
            'vendor' => $grn->purchaseOrder?->vendor?->name,
            'received_date' => $grn->received_date?->toDateString(),
            'received_by' => $grn->receivedBy?->name,
            'created_at' => $grn->created_at?->toIso8601String(),
            'items' => $grn->items->map(fn ($i) => [
                'po_item_id' => $i->po_item_id,
                'material_id' => $i->poItem?->material_id,
                'ordered_qty' => $i->poItem ? (float) $i->poItem->quantity : null,
                'received_qty' => (float) $i->received_qty,
                'accepted_qty' => (float) $i->accepted_qty,
                'rejected_qty' => (float) $i->rejected_qty,
            ])->values(),
        ]]);
    }

    public function store(StoreGrnRequest $request): JsonResponse
    {
        $grn = $this->service->receive(GrnDTO::fromArray($request->validated()), $request->user());

        return (new GrnResource($grn))->response()->setStatusCode(201);
    }
}
