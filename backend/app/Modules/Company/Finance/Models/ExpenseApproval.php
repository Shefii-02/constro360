<?php

declare(strict_types=1);

namespace App\Modules\Company\Finance\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ExpenseApproval extends Model
{
    public $timestamps = false;

    protected $fillable = ['expense_id', 'approver_id', 'status', 'approved_at'];

    protected $casts = ['approved_at' => 'datetime'];

    public function expense(): BelongsTo
    {
        return $this->belongsTo(Expense::class);
    }
}
