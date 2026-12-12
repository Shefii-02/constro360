<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Models;

use Illuminate\Database\Eloquent\Model;

class Delay extends Model
{
    public $timestamps = false;

    protected $fillable = ['project_id', 'activity_id', 'reason', 'delay_days', 'logged_by'];
}
