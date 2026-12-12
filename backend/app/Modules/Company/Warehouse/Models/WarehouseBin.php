<?php

declare(strict_types=1);

namespace App\Modules\Company\Warehouse\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WarehouseBin extends Model
{
    protected $fillable = ['warehouse_id', 'code', 'zone', 'rack', 'capacity', 'is_active'];

    protected $casts = ['capacity' => 'float', 'is_active' => 'boolean'];

    public function warehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class);
    }
}
