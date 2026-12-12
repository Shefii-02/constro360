<?php

declare(strict_types=1);

namespace App\Modules\Company\Finance\Models;

use Illuminate\Database\Eloquent\Model;

class PettyCash extends Model
{
    protected $table = 'petty_cash';

    protected $fillable = ['project_id', 'type', 'voucher_no', 'category', 'amount', 'purpose', 'date', 'handled_by', 'expense_id'];

    protected $casts = [
        'amount' => 'decimal:2',
        'date' => 'date:Y-m-d',
    ];

    public function handler(): \Illuminate\Database\Eloquent\Relations\BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class, 'handled_by');
    }
}
