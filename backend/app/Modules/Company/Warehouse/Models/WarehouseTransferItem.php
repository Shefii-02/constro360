<?php

declare(strict_types=1);

namespace App\Modules\Company\Warehouse\Models;

use App\Modules\Company\Inventory\Models\MaterialMaster;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WarehouseTransferItem extends Model
{
    public $timestamps = false;

    protected $fillable = ['warehouse_transfer_id', 'material_id', 'quantity', 'received_quantity', 'unit_cost'];

    protected $casts = ['quantity' => 'float', 'received_quantity' => 'float', 'unit_cost' => 'float'];

    public function material(): BelongsTo
    {
        return $this->belongsTo(MaterialMaster::class, 'material_id');
    }
}
