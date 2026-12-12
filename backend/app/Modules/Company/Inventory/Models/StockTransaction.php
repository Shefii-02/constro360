<?php

declare(strict_types=1);

namespace App\Modules\Company\Inventory\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StockTransaction extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'project_id', 'material_id', 'type', 'quantity',
        'reference_type', 'reference_id', 'transacted_at', 'transacted_by',
    ];

    protected $casts = [
        'quantity' => 'decimal:3',
        'transacted_at' => 'datetime',
    ];

    public function material(): BelongsTo
    {
        return $this->belongsTo(MaterialMaster::class, 'material_id');
    }
}
