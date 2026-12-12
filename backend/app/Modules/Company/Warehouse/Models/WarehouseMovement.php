<?php

declare(strict_types=1);

namespace App\Modules\Company\Warehouse\Models;

use App\Models\User;
use App\Modules\Company\Inventory\Models\MaterialMaster;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WarehouseMovement extends Model
{
    protected $fillable = [
        'warehouse_id', 'material_id', 'bin_id', 'type', 'quantity', 'unit_cost', 'balance_after',
        'reference_type', 'reference_id', 'project_id', 'remarks', 'moved_by', 'moved_at',
    ];

    protected $casts = ['quantity' => 'float', 'unit_cost' => 'float', 'balance_after' => 'float', 'moved_at' => 'datetime'];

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

    public function mover(): BelongsTo
    {
        return $this->belongsTo(User::class, 'moved_by');
    }
}
