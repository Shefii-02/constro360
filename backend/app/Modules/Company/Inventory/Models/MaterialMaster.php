<?php

declare(strict_types=1);

namespace App\Modules\Company\Inventory\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class MaterialMaster extends Model
{
    protected $table = 'material_master';

    public $timestamps = false;

    protected $fillable = ['code', 'name', 'category_id', 'unit', 'reorder_level'];

    protected $casts = ['reorder_level' => 'decimal:3'];
    use SoftDeletes;

    public function category(): BelongsTo
    {
        return $this->belongsTo(MaterialCategory::class, 'category_id');
    }

    public function siteInventories(): HasMany
    {
        return $this->hasMany(SiteInventory::class, 'material_id');
    }
}
