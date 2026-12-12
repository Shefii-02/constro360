<?php

declare(strict_types=1);

namespace App\Modules\Company\Inventory\Models;

use Illuminate\Database\Eloquent\Model;

class StockValuation extends Model
{
    public $timestamps = false;

    protected $fillable = ['material_id', 'project_id', 'valuation_method', 'unit_cost', 'total_value', 'as_of_date'];

    protected $casts = [
        'unit_cost' => 'decimal:2',
        'total_value' => 'decimal:2',
        'as_of_date' => 'date:Y-m-d',
    ];
}
