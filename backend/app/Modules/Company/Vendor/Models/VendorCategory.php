<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class VendorCategory extends Model
{
    protected $fillable = ['code', 'name', 'description', 'status'];

    protected $casts = ['status' => 'boolean'];

    use SoftDeletes;
}
