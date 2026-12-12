<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Models;

use Illuminate\Database\Eloquent\Model;

class CostForecast extends Model
{
    public $timestamps = false;

    protected $fillable = ['project_id', 'forecast_date', 'projected_cost', 'variance_notes'];

    protected $casts = [
        'forecast_date' => 'date:Y-m-d',
        'projected_cost' => 'decimal:2',
    ];
}
