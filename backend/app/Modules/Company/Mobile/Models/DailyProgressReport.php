<?php

declare(strict_types=1);

namespace App\Modules\Company\Mobile\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * The consolidated "one screen, submit the whole day" report from the
 * Site Engineer mobile app — distinct from progress_updates (Module 4,
 * per-activity %) and attendance (Module 5, per-labourer). A DPR is a
 * summary snapshot: how many people were on site, what the weather was,
 * a free-text account of progress and issues, with photos attached via
 * SiteMedia (related_type = 'dpr').
 */
class DailyProgressReport extends Model
{
    protected $table = 'daily_progress_reports';

    protected $fillable = [
        'project_id', 'report_date', 'submitted_by', 'weather',
        'labour_count', 'progress_summary', 'issues_summary', 'status',
        'temperature_c', 'next_day_plan', 'submitted_at',
    ];

    protected $casts = ['report_date' => 'date:Y-m-d', 'temperature_c' => 'float', 'submitted_at' => 'datetime'];

    public function submittedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'submitted_by');
    }

    public function materials(): HasMany
    {
        return $this->hasMany(DprMaterial::class, 'dpr_id');
    }

    public function hindrances(): HasMany
    {
        return $this->hasMany(DprHindrance::class, 'dpr_id');
    }

    public function media(): HasMany
    {
        return $this->hasMany(SiteMedia::class, 'related_id')->where('related_type', 'dpr');
    }
}
