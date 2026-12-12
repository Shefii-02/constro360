<?php

declare(strict_types=1);

namespace App\Modules\Company\Inventory\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SiteInventory extends Model
{
    public $timestamps = false;

    protected $table = 'site_inventory';

    protected $fillable = ['project_id', 'material_id', 'quantity_on_hand', 'last_updated'];

    protected $casts = [
        'quantity_on_hand' => 'decimal:3',
        'last_updated' => 'datetime',
    ];

    public function material(): BelongsTo
    {
        return $this->belongsTo(MaterialMaster::class, 'material_id');
    }

    public function isBelowReorderLevel(): bool
    {
        return $this->material && $this->quantity_on_hand < $this->material->reorder_level;
    }
}
