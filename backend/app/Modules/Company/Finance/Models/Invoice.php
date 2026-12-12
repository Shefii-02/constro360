<?php

declare(strict_types=1);

namespace App\Modules\Company\Finance\Models;

use App\Modules\Company\CRM\Models\Client;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Invoice extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'project_id', 'client_id', 'invoice_number', 'invoice_date', 'supply_type', 'place_of_supply',
        'amount', 'subtotal', 'cgst', 'sgst', 'igst', 'retention_amount', 'due_date', 'status', 'notes',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'due_date' => 'date:Y-m-d',
        'invoice_date' => 'date:Y-m-d',
        'subtotal' => 'decimal:2',
        'cgst' => 'decimal:2',
        'sgst' => 'decimal:2',
        'igst' => 'decimal:2',
        'retention_amount' => 'decimal:2',
    ];

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(InvoiceItem::class);
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(\App\Modules\Company\ProjectExecution\Models\Project::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(PaymentReceived::class);
    }

    public function totalPaid(): float
    {
        return (float) $this->payments()->sum('amount');
    }

    public function balanceDue(): float
    {
        return round((float) $this->amount - $this->totalPaid(), 2);
    }
}
