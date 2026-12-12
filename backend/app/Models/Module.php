<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Referenced by FeatureAccessService::isModuleEnabled() since the very
 * first turn — created here now that a second consumer (ApprovalLevel's
 * neighbor, ModuleFeature) makes the gap obvious.
 */
class Module extends Model
{
    public $timestamps = false;

    protected $fillable = ['code', 'name', 'description', 'category', 'is_core', 'is_enabled'];

    protected $casts = [
        'is_core' => 'boolean',
        'is_enabled' => 'boolean',
    ];

    public function features(): HasMany
    {
        return $this->hasMany(ModuleFeature::class);
    }
}
