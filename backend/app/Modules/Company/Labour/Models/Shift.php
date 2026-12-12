<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Models;

use Illuminate\Database\Eloquent\Model;

class Shift extends Model
{
    public $timestamps = false;

    protected $fillable = ['name', 'start_time', 'end_time'];
}
