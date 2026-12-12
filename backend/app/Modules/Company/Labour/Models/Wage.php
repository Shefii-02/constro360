<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Wage extends Model
{
    public $timestamps = false;

    protected $table = 'wages';

    protected $fillable = [
        'labourer_id', 'period_start', 'period_end', 'base_amount',
        'overtime_amount', 'deductions', 'net_amount', 'status', 'paid_at',
    ];

    protected $casts = [
        'period_start' => 'date:Y-m-d',
        'period_end' => 'date:Y-m-d',
        'base_amount' => 'decimal:2',
        'overtime_amount' => 'decimal:2',
        'deductions' => 'decimal:2',
        'net_amount' => 'decimal:2',
        'paid_at' => 'datetime',
    ];

    public function labourer(): BelongsTo
    {
        return $this->belongsTo(Labourer::class);
    }
}
