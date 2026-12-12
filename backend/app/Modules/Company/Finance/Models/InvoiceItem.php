<?php

declare(strict_types=1);

namespace App\Modules\Company\Finance\Models;

use Illuminate\Database\Eloquent\Model;

class InvoiceItem extends Model
{
    public $timestamps = false;

    protected $fillable = ['invoice_id', 'description', 'hsn_sac', 'quantity', 'unit', 'rate', 'gst_rate', 'taxable_amount', 'tax_amount'];

    protected $casts = [
        'quantity' => 'float',
        'rate' => 'float',
        'gst_rate' => 'float',
        'taxable_amount' => 'float',
        'tax_amount' => 'float',
    ];
}
