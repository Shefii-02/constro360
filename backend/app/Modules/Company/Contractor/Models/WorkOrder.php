<?php

declare(strict_types=1);

namespace App\Modules\Company\Contractor\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class WorkOrder extends Model
{
    public $timestamps = false;

    protected $fillable = ['project_id', 'contractor_id', 'scope_of_work', 'value', 'retention_percent', 'tds_percent', 'start_date', 'end_date', 'status'];

    protected $casts = [
        'value' => 'decimal:2',
        'retention_percent' => 'decimal:2',
        'tds_percent' => 'decimal:2',
        'start_date' => 'date:Y-m-d',
        'end_date' => 'date:Y-m-d',
    ];

    public function contractor(): BelongsTo
    {
        return $this->belongsTo(Contractor::class);
    }

    public function runningBills(): HasMany
    {
        return $this->hasMany(RunningBill::class);
    }

    public function totalBilled(): float
    {
        return (float) $this->runningBills()->whereIn('status', ['approved', 'paid'])->sum('amount_approved');
    }

    /** Value already claimed by bills that are still waiting for a decision. */
    public function pendingClaims(): float
    {
        return (float) $this->runningBills()->where('status', 'submitted')->sum('amount_claimed');
    }

    public function remainingValue(): float
    {
        return round((float) $this->value - $this->totalBilled(), 2);
    }
}
