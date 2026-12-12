<?php

declare(strict_types=1);

namespace App\Modules\Company\Warehouse\Models;

use App\Models\User;
use App\Modules\Company\ProjectExecution\Models\Project;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Warehouse extends Model
{
    use SoftDeletes;

    protected $fillable = ['code', 'name', 'type', 'parent_id', 'project_id', 'address', 'manager_id', 'area_sqft', 'is_active'];

    protected $casts = ['is_active' => 'boolean', 'area_sqft' => 'float'];

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id');
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function manager(): BelongsTo
    {
        return $this->belongsTo(User::class, 'manager_id');
    }

    public function bins(): HasMany
    {
        return $this->hasMany(WarehouseBin::class);
    }

    public function stock(): HasMany
    {
        return $this->hasMany(WarehouseStock::class);
    }
}
