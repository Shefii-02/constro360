<?php

declare(strict_types=1);

namespace App\Modules\Company\Warehouse\Models;

use App\Modules\Company\Inventory\Models\MaterialMaster;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StockCountItem extends Model
{
    public $timestamps = false;

    protected $fillable = ['stock_count_id', 'material_id', 'bin_id', 'system_quantity', 'counted_quantity'];

    protected $casts = ['system_quantity' => 'float', 'counted_quantity' => 'float'];

    protected $appends = ['variance'];

    public function material(): BelongsTo
    {
        return $this->belongsTo(MaterialMaster::class, 'material_id');
    }

    public function getVarianceAttribute(): float
    {
        return round($this->counted_quantity - $this->system_quantity, 3);
    }
}
