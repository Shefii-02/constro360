<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EquipmentAssignment extends Model
{
    public $timestamps = false;

    protected $fillable = ['equipment_id', 'project_id', 'assigned_from', 'assigned_to_date'];

    protected $casts = [
        'assigned_from' => 'date:Y-m-d',
        'assigned_to_date' => 'date:Y-m-d',
    ];

    public function equipment(): BelongsTo
    {
        return $this->belongsTo(EquipmentAsset::class, 'equipment_id');
    }
}
