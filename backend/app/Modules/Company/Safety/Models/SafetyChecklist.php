<?php

declare(strict_types=1);

namespace App\Modules\Company\Safety\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class SafetyChecklist extends Model
{
    use SoftDeletes;

    protected $fillable = ['name', 'category', 'items', 'is_active'];

    protected $casts = ['items' => 'array', 'is_active' => 'boolean'];
}
