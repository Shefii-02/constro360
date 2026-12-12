<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Rfq extends Model
{
    public $timestamps = false;

    protected $fillable = ['project_id', 'title', 'due_date', 'status'];

    protected $casts = ['due_date' => 'date:Y-m-d'];

    public function vendors(): BelongsToMany
    {
        return $this->belongsToMany(Vendor::class, 'rfq_vendors')->withPivot('invited_at');
    }

    public function quotations(): HasMany
    {
        return $this->hasMany(Quotation::class);
    }
}
