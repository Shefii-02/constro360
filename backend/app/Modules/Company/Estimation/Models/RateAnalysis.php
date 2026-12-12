<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RateAnalysis extends Model
{
    public $timestamps = false;

    protected $table = 'rate_analysis';

    protected $fillable = ['boq_item_id', 'analysis_details', 'effective_date'];

    protected $casts = [
        'analysis_details' => 'array',
        'effective_date' => 'date:Y-m-d',
    ];

    public function boqItem(): BelongsTo
    {
        return $this->belongsTo(BoqItem::class);
    }
}
