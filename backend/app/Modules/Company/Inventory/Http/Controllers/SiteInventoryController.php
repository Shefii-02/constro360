<?php

declare(strict_types=1);

namespace App\Modules\Company\Inventory\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Inventory\DTOs\StockTransactionDTO;
use App\Modules\Company\Inventory\Http\Requests\StoreStockTransactionRequest;
use App\Modules\Company\Inventory\Http\Resources\SiteInventoryResource;
use App\Modules\Company\Inventory\Models\SiteInventory;
use App\Modules\Company\Inventory\Services\InventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class SiteInventoryController extends Controller
{
    public function __construct(private readonly InventoryService $service) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $data = $request->validate(['project_id' => ['required', 'integer', 'exists:projects,id']]);

        return SiteInventoryResource::collection(
            SiteInventory::query()->with('material')->where('project_id', $data['project_id'])->get()
        );
    }

    public function storeReceipt(StoreStockTransactionRequest $request): JsonResponse
    {
        $dto = StockTransactionDTO::fromArray([...$request->validated(), 'type' => 'receipt']);
        $transaction = $this->service->recordTransaction($dto, $request->user());

        return response()->json($transaction, 201);
    }

    public function storeConsumption(StoreStockTransactionRequest $request): JsonResponse
    {
        $dto = StockTransactionDTO::fromArray([...$request->validated(), 'type' => 'consumption']);
        $transaction = $this->service->recordTransaction($dto, $request->user());

        return response()->json($transaction, 201);
    }
}
