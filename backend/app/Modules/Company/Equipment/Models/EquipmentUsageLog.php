<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Models;

use App\Modules\Company\ProjectExecution\Models\Project;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EquipmentUsageLog extends Model
{
    protected $fillable = [
        'equipment_id', 'project_id', 'log_date', 'start_meter', 'end_meter', 'idle_hours',
        'operator_name', 'work_description', 'logged_by',
    ];

    protected $casts = ['log_date' => 'date:Y-m-d', 'start_meter' => 'float', 'end_meter' => 'float', 'idle_hours' => 'float'];

    protected $appends = ['worked'];

    public function getWorkedAttribute(): float
    {
        return round($this->end_meter - $this->start_meter, 1);
    }

    public function equipment(): BelongsTo
    {
        return $this->belongsTo(EquipmentAsset::class, 'equipment_id');
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
