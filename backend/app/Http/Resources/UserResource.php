<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Module;
use App\Models\ModuleFeature;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $this->resource;
        $modules = Module::query()->pluck('is_enabled', 'code');
        $features = ModuleFeature::query()->pluck('is_enabled', 'code');
        $permissions = $user->roles()->with('permissions')->get()->pluck('permissions')->flatten()->pluck('code')->unique()->values();
        return ['id' => $this->id, 'name' => $this->name, 'email' => $this->email, 'phone' => $this->phone, 'status' => $this->status, 'last_login_at' => $this->last_login_at, 'roles' => $user->roles()->pluck('name')->values(), 'permissions' => ['modules' => $modules, 'features' => $features, 'permissions' => $permissions,],];
    }
}
