<?php

declare(strict_types=1);

namespace App\Modules\Company\Warehouse\Models;

use App\Modules\Company\Inventory\Models\MaterialMaster;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WarehouseStock extends Model
{
    protected $table = 'warehouse_stock';

    protected $fillable = ['warehouse_id', 'material_id', 'bin_id', 'quantity', 'avg_unit_cost', 'last_movement_at'];

    protected $casts = [
        'quantity' => 'float',
        'avg_unit_cost' => 'float',
        'last_movement_at' => 'datetime',
    ];

    public function warehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class);
    }

    public function material(): BelongsTo
    {
        return $this->belongsTo(MaterialMaster::class, 'material_id');
    }

    public function bin(): BelongsTo
    {
        return $this->belongsTo(WarehouseBin::class, 'bin_id');
    }
}
