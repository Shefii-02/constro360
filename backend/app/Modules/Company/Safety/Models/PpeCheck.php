<?php

declare(strict_types=1);

namespace App\Modules\Company\Safety\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PpeCheck extends Model
{
    protected $fillable = [
        'project_id', 'check_date', 'workers_checked', 'workers_compliant',
        'missing_items', 'checked_by', 'remarks',
    ];

    protected $casts = ['check_date' => 'date:Y-m-d', 'missing_items' => 'array'];

    public function checker(): BelongsTo
    {
        return $this->belongsTo(User::class, 'checked_by');
    }

    public function compliancePercent(): float
    {
        return $this->workers_checked > 0
            ? round($this->workers_compliant / $this->workers_checked * 100, 2)
            : 100.0;
    }
}
