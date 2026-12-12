<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProgressUpdate extends Model
{
    public $timestamps = false;

    protected $fillable = ['project_id', 'activity_id', 'report_date', 'percent_complete', 'remarks', 'reported_by'];

    protected $casts = [
        'report_date' => 'date:Y-m-d',
        'percent_complete' => 'decimal:2',
    ];

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
