<?php

declare(strict_types=1);

namespace App\Modules\Company\Warehouse\Models;

use App\Modules\Company\Inventory\Models\MaterialMaster;
use App\Modules\Company\ProjectExecution\Models\Project;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StockReservation extends Model
{
    protected $fillable = ['warehouse_id', 'material_id', 'project_id', 'quantity', 'status', 'needed_by', 'remarks', 'reserved_by'];

    protected $casts = ['quantity' => 'float', 'needed_by' => 'date:Y-m-d'];

    public function warehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class);
    }

    public function material(): BelongsTo
    {
        return $this->belongsTo(MaterialMaster::class, 'material_id');
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
