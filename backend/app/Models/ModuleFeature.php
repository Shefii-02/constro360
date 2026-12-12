<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ModuleFeature extends Model
{
    public $timestamps = false;

    protected $fillable = ['module_id', 'code', 'name', 'description', 'is_core', 'is_enabled', 'display_order'];

    protected $casts = [
        'is_core' => 'boolean',
        'is_enabled' => 'boolean',
    ];

    public function module(): BelongsTo
    {
        return $this->belongsTo(Module::class);
    }
}
