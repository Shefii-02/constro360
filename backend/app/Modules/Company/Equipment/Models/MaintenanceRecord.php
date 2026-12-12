<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MaintenanceRecord extends Model
{
    protected $fillable = [
        'job_no', 'equipment_id', 'maintenance_schedule_id', 'type', 'status', 'description', 'work_done',
        'reported_at', 'started_at', 'completed_at', 'meter_reading', 'labour_cost', 'parts_cost', 'vendor', 'reported_by',
    ];

    protected $casts = [
        'reported_at' => 'datetime',
        'started_at' => 'datetime',
        'completed_at' => 'datetime',
        'meter_reading' => 'float',
        'labour_cost' => 'float',
        'parts_cost' => 'float',
    ];

    protected $appends = ['total_cost', 'downtime_hours'];

    public function getTotalCostAttribute(): float
    {
        return round($this->labour_cost + $this->parts_cost, 2);
    }

    /** Hours from report to completion (or to now while still open). */
    public function getDowntimeHoursAttribute(): float
    {
        $end = $this->completed_at ?? now();

        return $this->reported_at ? round($this->reported_at->diffInMinutes($end) / 60, 1) : 0.0;
    }

    public function equipment(): BelongsTo
    {
        return $this->belongsTo(EquipmentAsset::class, 'equipment_id');
    }

    public function schedule(): BelongsTo
    {
        return $this->belongsTo(MaintenanceSchedule::class, 'maintenance_schedule_id');
    }

    public function reporter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reported_by');
    }
}
