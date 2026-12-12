<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EquipmentOperator extends Model
{
    protected $fillable = ['equipment_id', 'labourer_id', 'operator_name', 'licence_no', 'from_date', 'to_date'];

    protected $casts = ['from_date' => 'date:Y-m-d', 'to_date' => 'date:Y-m-d'];

    public function equipment(): BelongsTo
    {
        return $this->belongsTo(EquipmentAsset::class, 'equipment_id');
    }
}
