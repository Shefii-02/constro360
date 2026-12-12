<?php

declare(strict_types=1);

namespace App\Modules\Company\Finance\Models;

use Illuminate\Database\Eloquent\Model;

class FinancialReportsCache extends Model
{
    public $timestamps = false;

    protected $table = 'financial_reports_cache';

    protected $fillable = ['project_id', 'report_type', 'period', 'data', 'generated_at'];

    protected $casts = [
        'data' => 'array',
        'generated_at' => 'datetime',
    ];
}
