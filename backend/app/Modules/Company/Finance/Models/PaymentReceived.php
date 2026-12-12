<?php

declare(strict_types=1);

namespace App\Modules\Company\Finance\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PaymentReceived extends Model
{
    protected $table = 'payments_received';

    protected $fillable = ['invoice_id', 'amount', 'received_date', 'mode', 'reference_no'];

    protected $casts = [
        'amount' => 'decimal:2',
        'received_date' => 'date:Y-m-d',
    ];

    public function invoice(): BelongsTo
    {
        return $this->belongsTo(Invoice::class);
    }
}
