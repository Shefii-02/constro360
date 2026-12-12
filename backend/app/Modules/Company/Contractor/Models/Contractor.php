<?php

declare(strict_types=1);

namespace App\Modules\Company\Contractor\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Contractor extends Model
{
    public $timestamps = false;

    protected $fillable = ['name', 'trade_type', 'contact_info', 'status'];

    public function workOrders(): HasMany
    {
        return $this->hasMany(WorkOrder::class);
    }

    public function evaluations(): HasMany
    {
        return $this->hasMany(ContractorEvaluation::class);
    }

    public function averageRating(): ?float
    {
        return $this->evaluations()->avg('rating');
    }
}
