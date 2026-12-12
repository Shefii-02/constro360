<?php

declare(strict_types=1);

namespace App\Modules\Company\Contractor\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RunningBill extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'work_order_id', 'bill_number', 'period', 'amount_claimed',
        'amount_approved', 'retention_percent', 'retention_amount', 'tds_percent', 'tds_amount',
        'other_deductions', 'net_payable', 'status', 'submitted_at',
    ];

    protected $casts = [
        'amount_claimed' => 'decimal:2',
        'amount_approved' => 'decimal:2',
        'retention_amount' => 'decimal:2',
        'tds_amount' => 'decimal:2',
        'other_deductions' => 'decimal:2',
        'net_payable' => 'decimal:2',
        'submitted_at' => 'datetime',
    ];

    public function workOrder(): BelongsTo
    {
        return $this->belongsTo(WorkOrder::class);
    }
}
