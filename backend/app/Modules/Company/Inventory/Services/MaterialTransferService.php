<?php

declare(strict_types=1);

namespace App\Modules\Company\Inventory\Services;

use App\Models\User;
use App\Modules\Company\Inventory\DTOs\MaterialTransferDTO;
use App\Modules\Company\Inventory\DTOs\StockTransactionDTO;
use App\Modules\Company\Inventory\Models\MaterialTransfer;
use Illuminate\Support\Facades\DB;

/**
 * A transfer is atomically two stock transactions (outbound from the
 * source project, inbound to the destination) plus one material_transfers
 * audit row — all in a single DB transaction so a transfer can never leave
 * stock "in flight" (deducted from one project without landing in the
 * other) if something fails partway.
 */
final class MaterialTransferService
{
    public function __construct(private readonly InventoryService $inventory) {}

    public function transfer(MaterialTransferDTO $dto, User $approver): MaterialTransfer
    {
        return DB::transaction(function () use ($dto, $approver) {
            $this->inventory->recordTransaction(
                new StockTransactionDTO($dto->fromProjectId, $dto->materialId, 'transfer', $dto->quantity),
                $approver,
                'out'
            );

            $this->inventory->recordTransaction(
                new StockTransactionDTO($dto->toProjectId, $dto->materialId, 'transfer', $dto->quantity),
                $approver,
                'in'
            );

            return MaterialTransfer::query()->create([
                'from_project_id' => $dto->fromProjectId,
                'to_project_id' => $dto->toProjectId,
                'material_id' => $dto->materialId,
                'quantity' => $dto->quantity,
                'transfer_date' => $dto->transferDate,
                'approved_by' => $approver->id,
            ]);
        });
    }
}
