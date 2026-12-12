<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MaintenanceSchedule extends Model
{
    protected $fillable = [
        'equipment_id', 'task', 'interval_type', 'interval_value', 'last_done_date', 'last_done_meter',
        'next_due_date', 'next_due_meter', 'is_active',
    ];

    protected $casts = [
        'last_done_date' => 'date:Y-m-d',
        'next_due_date' => 'date:Y-m-d',
        'last_done_meter' => 'float',
        'next_due_meter' => 'float',
        'is_active' => 'boolean',
    ];

    public function equipment(): BelongsTo
    {
        return $this->belongsTo(EquipmentAsset::class, 'equipment_id');
    }

    /** Recomputes the next due point from the last time the task was done. */
    public function rollForward(string $doneDate, ?float $doneMeter): void
    {
        $this->last_done_date = $doneDate;
        $this->last_done_meter = $doneMeter;
        if ($this->interval_type === 'days') {
            $this->next_due_date = \Carbon\Carbon::parse($doneDate)->addDays($this->interval_value)->toDateString();
            $this->next_due_meter = null;
        } else {
            $this->next_due_meter = ($doneMeter ?? 0) + $this->interval_value;
            $this->next_due_date = null;
        }
        $this->save();
    }
}
