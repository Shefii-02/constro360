<?php

declare(strict_types=1);

namespace App\Modules\Company\Mobile\Models;

use Illuminate\Database\Eloquent\Model;

class DprMaterial extends Model
{
    protected $table = 'dpr_materials';

    protected $fillable = ['dpr_id', 'material_id', 'name', 'quantity', 'unit'];

    protected $casts = ['quantity' => 'float'];
}
