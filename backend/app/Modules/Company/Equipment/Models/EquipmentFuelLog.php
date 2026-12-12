<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Models;

use App\Modules\Company\ProjectExecution\Models\Project;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EquipmentFuelLog extends Model
{
    protected $fillable = ['equipment_id', 'project_id', 'log_date', 'quantity', 'rate', 'amount', 'meter_reading', 'vendor', 'filled_by'];

    protected $casts = ['log_date' => 'date:Y-m-d', 'quantity' => 'float', 'rate' => 'float', 'amount' => 'float', 'meter_reading' => 'float'];

    public function equipment(): BelongsTo
    {
        return $this->belongsTo(EquipmentAsset::class, 'equipment_id');
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
