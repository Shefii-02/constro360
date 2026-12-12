<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VendorRateComparison extends Model
{
    public $timestamps = false;

    protected $fillable = ['boq_item_id', 'vendor_id', 'quoted_rate', 'quote_date'];

    protected $casts = [
        'quoted_rate' => 'decimal:2',
        'quote_date' => 'date:Y-m-d',
    ];

    public function boqItem(): BelongsTo
    {
        return $this->belongsTo(BoqItem::class);
    }

    // Vendor::class model arrives with Module 9 (Vendor Management).
    // Kept as a plain FK reference until then — see vendors stub migration.
}
