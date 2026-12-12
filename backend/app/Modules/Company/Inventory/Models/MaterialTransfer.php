<?php

declare(strict_types=1);

namespace App\Modules\Company\Inventory\Models;

use Illuminate\Database\Eloquent\Model;

class MaterialTransfer extends Model
{
    public $timestamps = false;

    protected $fillable = ['from_project_id', 'to_project_id', 'material_id', 'quantity', 'transfer_date', 'approved_by'];

    protected $casts = [
        'quantity' => 'decimal:3',
        'transfer_date' => 'date:Y-m-d',
    ];
}
