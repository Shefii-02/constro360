<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\Models;

use Illuminate\Database\Eloquent\Model;

class Checklist extends Model
{
    public $timestamps = false;

    protected $fillable = ['name', 'category'];
}
