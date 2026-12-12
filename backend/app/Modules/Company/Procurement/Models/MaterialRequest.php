<?php

declare(strict_types=1);

namespace App\Modules\Company\Procurement\Models;

use App\Models\User;
use App\Modules\Company\Inventory\Models\MaterialMaster;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MaterialRequest extends Model
{
    public $timestamps = false;

    protected $fillable = ['project_id', 'requested_by', 'material_id', 'quantity', 'required_by_date', 'status'];

    protected $casts = [
        'quantity' => 'decimal:3',
        'required_by_date' => 'date:Y-m-d',
    ];

    public function material(): BelongsTo
    {
        return $this->belongsTo(MaterialMaster::class, 'material_id');
    }

    public function requestedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requested_by');
    }
}
