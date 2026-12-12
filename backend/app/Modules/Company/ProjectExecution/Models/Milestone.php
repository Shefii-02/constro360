<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Models;

use Illuminate\Database\Eloquent\Model;

class Milestone extends Model
{
    public $timestamps = false;

    protected $fillable = ['project_id', 'name', 'target_date', 'actual_date', 'status'];

    protected $casts = [
        'target_date' => 'date:Y-m-d',
        'actual_date' => 'date:Y-m-d',
    ];
}
