<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Models;

use Illuminate\Database\Eloquent\Model;

class ResourcePlan extends Model
{
    public $timestamps = false;

    protected $fillable = ['project_id', 'activity_id', 'resource_type', 'resource_ref_id', 'planned_qty'];

    protected $casts = ['planned_qty' => 'decimal:3'];
}
