<?php

declare(strict_types=1);

namespace App\Modules\Company\Warehouse\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StockCount extends Model
{
    protected $fillable = ['warehouse_id', 'count_date', 'status', 'counted_by', 'posted_at', 'remarks'];

    protected $casts = ['count_date' => 'date:Y-m-d', 'posted_at' => 'datetime'];

    public function items(): HasMany
    {
        return $this->hasMany(StockCountItem::class);
    }

    public function warehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class);
    }

    public function counter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'counted_by');
    }
}
