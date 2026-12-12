<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VendorAgreement extends Model
{
    public $timestamps = false;

    // contract_id: no FK yet — `contracts` table arrives with Module 12 (DMS).
    protected $fillable = ['vendor_id', 'contract_id', 'start_date', 'end_date'];

    protected $casts = [
        'start_date' => 'date:Y-m-d',
        'end_date' => 'date:Y-m-d',
    ];

    public function vendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class);
    }
}
