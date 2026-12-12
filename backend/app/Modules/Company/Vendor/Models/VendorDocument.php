<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VendorDocument extends Model
{
    public $timestamps = false;

    protected $fillable = ['vendor_id', 'doc_type', 'file_url', 'verified', 'verified_by'];

    protected $casts = ['verified' => 'boolean'];

    public function vendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class);
    }
}
