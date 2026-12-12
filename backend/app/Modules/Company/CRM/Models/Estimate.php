<?php
namespace App\Modules\Company\CRM\Models;

use App\Models\User;
use App\Modules\Company\Estimation\Models\Boq;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Estimate extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'boq_id', 'estimate_number', 'version', 'status',
        'material_cost', 'labour_cost', 'equipment_cost', 'subcontractor_cost', 'other_cost',
        'overhead_amount', 'contingency_amount', 'profit_amount', 'total_cost', 'selling_price',
        'notes', 'created_by',
    ];

    protected $casts = [
        'material_cost' => 'decimal:2',
        'labour_cost' => 'decimal:2',
        'equipment_cost' => 'decimal:2',
        'subcontractor_cost' => 'decimal:2',
        'other_cost' => 'decimal:2',
        'overhead_amount' => 'decimal:2',
        'contingency_amount' => 'decimal:2',
        'profit_amount' => 'decimal:2',
        'total_cost' => 'decimal:2',
        'selling_price' => 'decimal:2',
    ];

    public function boq()
    {
        return $this->belongsTo(Boq::class);
    }

    public function items()
    {
        return $this->hasMany(EstimateItem::class);
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
