<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CorrectiveAction extends Model
{
    public $timestamps = false;

    protected $fillable = ['ncr_id', 'action_description', 'assigned_to', 'due_date', 'status'];

    protected $casts = ['due_date' => 'date:Y-m-d'];

    public function ncr(): BelongsTo
    {
        return $this->belongsTo(Ncr::class);
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class, 'assigned_to');
    }
}
