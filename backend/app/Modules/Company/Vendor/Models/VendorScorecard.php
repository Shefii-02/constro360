<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VendorScorecard extends Model
{
    public $timestamps = false;

    protected $fillable = ['vendor_id', 'period', 'delivery_score', 'quality_score', 'overall_rating'];

    protected $casts = [
        'delivery_score' => 'decimal:2',
        'quality_score' => 'decimal:2',
        'overall_rating' => 'decimal:2',
    ];

    public function vendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class);
    }
}
