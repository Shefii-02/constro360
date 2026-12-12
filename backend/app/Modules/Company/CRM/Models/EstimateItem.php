<?php
namespace App\Modules\Company\CRM\Models;

use App\Modules\Company\Estimation\Models\BoqItem;
use Illuminate\Database\Eloquent\Model;

class EstimateItem extends Model
{
    protected $fillable = [
        'estimate_id', 'boq_item_id',
        'material_rate', 'material_amount', 'labour_rate', 'labour_amount',
        'equipment_rate', 'equipment_amount', 'subcontractor_amount', 'other_amount',
        'total_cost', 'remarks',
    ];

    protected $casts = [
        'material_rate' => 'decimal:2',
        'material_amount' => 'decimal:2',
        'labour_rate' => 'decimal:2',
        'labour_amount' => 'decimal:2',
        'equipment_rate' => 'decimal:2',
        'equipment_amount' => 'decimal:2',
        'subcontractor_amount' => 'decimal:2',
        'other_amount' => 'decimal:2',
        'total_cost' => 'decimal:2',
    ];

    public function estimate()
    {
        return $this->belongsTo(Estimate::class);
    }

    public function boqItem()
    {
        // ASSUMPTION: your existing BOQ line-item model is called BoqItem — rename if different.
        return $this->belongsTo(BoqItem::class);
    }
}
