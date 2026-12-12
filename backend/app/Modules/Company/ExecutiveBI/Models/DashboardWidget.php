<?php

declare(strict_types=1);

namespace App\Modules\Company\ExecutiveBI\Models;

use Illuminate\Database\Eloquent\Model;

class DashboardWidget extends Model
{
    public $timestamps = false;

    protected $fillable = ['role', 'widget_type', 'config'];

    protected $casts = ['config' => 'array'];
}
