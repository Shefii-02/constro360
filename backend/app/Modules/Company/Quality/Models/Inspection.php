<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Inspection extends Model
{
    public $timestamps = false;

    protected $fillable = ['project_id', 'type', 'inspection_date', 'inspector_id', 'status'];

    protected $casts = ['inspection_date' => 'date:Y-m-d'];

    public function inspector(): BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class, 'inspector_id');
    }

    public function checklistItems(): HasMany
    {
        return $this->hasMany(ChecklistItem::class);
    }

    public function ncrs(): HasMany
    {
        return $this->hasMany(Ncr::class);
    }

    public function hasFailedItems(): bool
    {
        return $this->checklistItems()->where('result', 'fail')->exists();
    }
}
