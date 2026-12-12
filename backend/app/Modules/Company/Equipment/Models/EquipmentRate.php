<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class EquipmentRate extends Model
{
    protected $table = 'equipment_rates';

    protected $fillable = [
        'equipment_id',
        'rate',
        'effective_from',
        'effective_to',
        'source',
        'notes',
        'status',
    ];

    protected $casts = [
        'rate' => 'decimal:2',
        'effective_from' => 'date:Y-m-d',
        'effective_to' => 'date:Y-m-d',
    ];

    /**
     * Works out which rate applies today for one machine: the latest rate whose effective date has
     * arrived is "active"; earlier ones are "superseded" and are closed the day before the next
     * rate starts; later ones are "scheduled". Run after every change and before reads, so a rate
     * that starts tomorrow becomes active on its own.
     */
    public static function refreshStatuses(int $equipmentId): void
    {
        $today = now()->toDateString();
        $rates = static::query()->where('equipment_id', $equipmentId)->orderBy('effective_from')->orderBy('id')->get();
        $currentId = $rates->filter(fn ($r) => $r->effective_from->toDateString() <= $today)->last()?->id;

        foreach ($rates as $i => $rate) {
            $next = $rates[$i + 1] ?? null;
            $status = $rate->id === $currentId ? 'active' : ($rate->effective_from->toDateString() > $today ? 'scheduled' : 'superseded');
            // A rate ends the day before the next one starts (never before its own start, for same-day duplicates).
            $to = $next ? max($next->effective_from->copy()->subDay()->toDateString(), $rate->effective_from->toDateString()) : null;

            if ($rate->status !== $status || $rate->effective_to?->toDateString() !== $to) {
                static::query()->whereKey($rate->id)->update(['status' => $status, 'effective_to' => $to]);
            }
        }
    }

    public function equipment(): BelongsTo
    {
        return $this->belongsTo(
            EquipmentAsset::class,
            'equipment_id'
        );
    }
}
