<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Boq extends Model
{
    use SoftDeletes;

    protected $table = 'boqs';

    protected $fillable = [
        'project_id', 'lead_id', 'boq_code', 'title', 'description', 'version', 'status', 'created_by',
    ];

    protected $casts = [
        'version' => 'integer',
    ];

    public function items(): HasMany
    {
        return $this->hasMany(BoqItem::class);
    }

    public function budget(): HasMany
    {
        return $this->hasMany(Budget::class);
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(\App\Modules\Company\ProjectExecution\Models\Project::class);
    }

    public function lead(): BelongsTo
    {
        return $this->belongsTo(\App\Modules\Company\CRM\Models\Lead::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class, 'created_by');
    }

    public function totalAmount(): float
    {
        return (float) $this->items()->sum('amount');
    }
}
