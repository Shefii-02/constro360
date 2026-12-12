<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class BoqItem extends Model
{
    use SoftDeletes;

    public const CATEGORIES = ['material', 'labour', 'equipment', 'subcontract', 'other'];


    protected $fillable = [
        'boq_id', 'boq_item_master_id', 'item_code', 'description', 'category', 'unit', 'quantity', 'rate', 'amount', 'notes',
    ];

    protected $casts = [
        'quantity' => 'decimal:3',
        'rate' => 'decimal:2',
        'amount' => 'decimal:2',
    ];

    public function master(): BelongsTo
    {
        return $this->belongsTo(\App\Models\BoqItemMaster::class, 'boq_item_master_id')->withTrashed();
    }

    public function boq(): BelongsTo
    {
        return $this->belongsTo(Boq::class);
    }

    public function rateAnalysis(): HasMany
    {
        return $this->hasMany(RateAnalysis::class);
    }

    public function vendorComparisons(): HasMany
    {
        return $this->hasMany(VendorRateComparison::class);
    }
}
