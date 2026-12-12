<?php

declare(strict_types=1);

namespace App\Modules\Company\Analytics\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Every analytics endpoint computes fresh on request (see AnalyticsService)
 * — this table exists purely as an optional cache for expensive reports
 * a caller explicitly wants snapshotted (e.g. a monthly P&L someone will
 * reference repeatedly), not something every read goes through.
 */
class AnalyticsSnapshot extends Model
{
    public $timestamps = false;

    protected $table = 'analytics_snapshots';

    protected $fillable = ['project_id', 'metric_type', 'period', 'value', 'generated_at'];

    protected $casts = [
        'value' => 'array',
        'generated_at' => 'datetime',
    ];
}
