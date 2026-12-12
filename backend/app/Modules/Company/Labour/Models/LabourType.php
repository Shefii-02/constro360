<?php

namespace App\Modules\Company\Labour\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class LabourType extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'code',
        'name',
        'category',
        'unit',
        'description',
        'status',
    ];
     protected $casts = [
        'status' => 'string',
    ];

    public function rates()
    {
        return $this->hasMany(LabourRate::class);
    }
}
