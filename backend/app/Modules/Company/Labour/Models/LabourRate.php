<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LabourRate extends Model
{
    protected $table = 'labour_rates';

    protected $fillable = [
        'labour_type_id',
        'rate',
        'effective_from',
        'effective_to',
        'source',
        'notes',
        'status',
    ];

    protected $casts = [
        'labour_type_id' => 'integer',
        'rate' => 'decimal:2',
        'effective_from' => 'date:Y-m-d',
        'effective_to' => 'date:Y-m-d',
    ];

    public function labourType(): BelongsTo
    {
        return $this->belongsTo(
            LabourType::class,
            'labour_type_id'
        );
    }
}
