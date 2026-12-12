<?php

declare(strict_types=1);

namespace App\Modules\Company\Finance\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BudgetLine extends Model
{
    public const CATEGORIES = ['material', 'labour', 'subcontract', 'equipment', 'overheads', 'site_expenses', 'other'];

    protected $fillable = ['project_id', 'cost_center_id', 'category', 'amount', 'notes'];

    protected $casts = ['amount' => 'float'];

    public function costCenter(): BelongsTo
    {
        return $this->belongsTo(CostCenter::class);
    }
}
