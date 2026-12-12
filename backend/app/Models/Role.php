<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * Core RBAC model, referenced since Part A of the architecture plan but
 * not previously created as an actual class — every module's DTOs/
 * services referenced `roles` by table name only until ApprovalLevel
 * needed a real belongsTo(Role::class) relation.
 */
class Role extends Model
{
    public $timestamps = false;

    protected $fillable = ['name', 'is_system_role'];

    protected $casts = ['is_system_role' => 'boolean'];

    public function permissions(): BelongsToMany
    {
        return $this->belongsToMany(Permission::class, 'role_permissions');
    }

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'user_roles');
    }
}
