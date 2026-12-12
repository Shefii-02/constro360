<?php

namespace App\Modules\Company\Vendor\Models;

use App\Modules\Company\Inventory\Models\MaterialMaster;
use Illuminate\Database\Eloquent\Model;

class VendorMaterialRate extends Model
{
    protected $fillable = [
        'vendor_id',
        'material_id',
        'rate',
        'effective_from',
        'effective_to',
        'source',
        'notes',
        'status',
    ];

    protected $casts = [
        'effective_from' => 'date:Y-m-d',
        'effective_to' => 'date:Y-m-d',
        'rate' => 'decimal:2',
        'status' => 'boolean',
    ];

    public function vendor()
    {
        return $this->belongsTo(Vendor::class);
    }

    public function material()
    {
        return $this->belongsTo(MaterialMaster::class);
    }
}
