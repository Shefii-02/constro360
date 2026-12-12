<?php

declare(strict_types=1);

namespace App\Modules\Company\Safety\Models;

use Illuminate\Database\Eloquent\Model;

class SafetyTraining extends Model
{
    protected $fillable = [
        'project_id', 'title', 'type', 'training_date', 'trainer', 'duration_hours', 'attendees', 'topics',
    ];

    protected $casts = ['training_date' => 'date:Y-m-d', 'attendees' => 'array', 'duration_hours' => 'float'];
}
