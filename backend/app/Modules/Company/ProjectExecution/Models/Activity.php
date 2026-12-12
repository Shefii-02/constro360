<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Activity extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'wbs_item_id', 'name', 'planned_start', 'planned_end',
        'actual_start', 'actual_end', 'status', 'dependency_id',
    ];

    protected $casts = [
        'planned_start' => 'date:Y-m-d',
        'planned_end' => 'date:Y-m-d',
        'actual_start' => 'date:Y-m-d',
        'actual_end' => 'date:Y-m-d',
    ];

    public function wbsItem(): BelongsTo
    {
        return $this->belongsTo(WbsItem::class);
    }

    public function dependency(): BelongsTo
    {
        return $this->belongsTo(self::class, 'dependency_id');
    }
}
