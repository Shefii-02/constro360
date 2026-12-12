<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Budget extends Model
{
    public $timestamps = false;

    protected $fillable = ['project_id', 'boq_id', 'total_budget', 'approved_by', 'approved_at'];

    protected $casts = [
        'total_budget' => 'decimal:2',
        'approved_at' => 'datetime',
    ];

    public function boq(): BelongsTo
    {
        return $this->belongsTo(Boq::class);
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class, 'approved_by');
    }
}
