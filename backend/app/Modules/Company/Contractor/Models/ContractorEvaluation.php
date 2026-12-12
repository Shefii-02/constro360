<?php

declare(strict_types=1);

namespace App\Modules\Company\Contractor\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ContractorEvaluation extends Model
{
    public $timestamps = false;

    protected $fillable = ['contractor_id', 'project_id', 'rating', 'remarks', 'evaluated_by', 'evaluated_at'];

    protected $casts = [
        'rating' => 'decimal:2',
        'evaluated_at' => 'datetime',
    ];

    public function contractor(): BelongsTo
    {
        return $this->belongsTo(Contractor::class);
    }
}
