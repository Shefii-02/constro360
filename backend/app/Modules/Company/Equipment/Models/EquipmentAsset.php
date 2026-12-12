<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Models;


use App\Modules\Company\Inventory\Models\MaterialCategory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class EquipmentAsset extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'code', 'name', 'unit', 'description', 'category', 'ownership_type', 'status',
        'registration_no', 'make_model', 'manufacture_year', 'purchase_date', 'purchase_cost',
        'fuel_type', 'meter_unit', 'current_meter',
    ];

    protected $casts = ['purchase_date' => 'date:Y-m-d', 'purchase_cost' => 'float', 'current_meter' => 'float'];

    public function assignments(): HasMany
    {
        return $this->hasMany(EquipmentAssignment::class, 'equipment_id');
    }

    public function currentAssignment(): ?EquipmentAssignment
    {
        return $this->assignments()->whereNull('assigned_to_date')->latest('assigned_from')->first();
    }

    public function rates(): HasMany
    {
        return $this->hasMany(
            EquipmentRate::class,
            'equipment_id',
            'id'
        )->orderByDesc('effective_from');
    }

    public function activeRate(): HasOne
    {
        return $this->hasOne(
            EquipmentRate::class,
            'equipment_id',
            'id'
        )
            ->where('status', 'active')
            ->latestOfMany('effective_from');
    }

    public function equipementCategory(): hasOne
    {
        return $this->hasOne(MaterialCategory::class, 'id', 'category');
    }
}
