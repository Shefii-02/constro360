<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class SkillCategory extends Model
{
    public const JOB_TYPES = ['skilled', 'semi_skilled', 'unskilled'];

    protected $fillable = ['job_type', 'name'];
    use SoftDeletes;
}
