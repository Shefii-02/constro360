<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Models;

use Illuminate\Database\Eloquent\Model;

class BaselineSchedule extends Model
{
    public $timestamps = false;

    protected $fillable = ['project_id', 'version', 'locked_at', 'locked_by'];

    protected $casts = ['locked_at' => 'datetime'];
}
