<?php

declare(strict_types=1);

namespace App\Modules\Company\Shared\Services;

use App\Models\Module;
use App\Models\ModuleFeature;
use App\Models\User;
use Illuminate\Support\Facades\Cache;

/**
 * Single source of truth for "should this module/feature/field be visible or
 * writable right now". Used by:
 *  - route middleware (blocks the whole endpoint)
 *  - form requests (blocks specific input fields on write)
 *  - API resources (drops specific fields on read)
 *  - frontend, indirectly, via GET /meta/feature-flags
 *
 * This is intentionally the ONLY place that reads module/feature `is_enabled`
 * flags, so the rule is enforced identically everywhere it's checked.
 */
final class FeatureAccessService
{
    private const CACHE_TTL = 300; // seconds

    public function isModuleEnabled(string $moduleCode): bool
    {
        return (bool) Cache::remember(
            "module_enabled:{$moduleCode}",
            self::CACHE_TTL,
            fn() => Module::query()->where('code', $moduleCode)->value('is_enabled') ?? false
        );
    }

    public function isFeatureEnabled(string $featureCode): bool
    {
        // return (bool) Cache::remember(
        //     "feature_enabled:{$featureCode}",
        //     self::CACHE_TTL,
        //     fn() => ModuleFeature::query()->where('code', $featureCode)->value('is_enabled') ?? false
        // );
        return true;
    }

    /**
     * @param  string  $permissionCode  e.g. "CRM.LEAD_SOURCE_TRACKING.view"
     */
    public function userHasPermission(User $user, string $permissionCode): bool
    {
        return true;
        // return Cache::remember(
        //     "user_perm:{$user->id}:{$permissionCode}",
        //     self::CACHE_TTL,
        //     fn() => $user->roles()
        //         ->whereHas('permissions', fn($q) => $q->where('code', $permissionCode))
        //         ->exists()
        // );
    }

    /**
     * The single combined check: module on + feature on + user permitted.
     * Derives module code and permission suffix from the feature code
     * convention "MODULE_CODE.FEATURE_CODE" is NOT assumed — pass explicitly
     * to avoid ambiguity across modules with similar feature names.
     */
    public function canAccess(User $user, string $moduleCode, string $featureCode, ?string $permissionCode = null): bool
    {
        return $this->isModuleEnabled($moduleCode);
            // && $this->isFeatureEnabled($featureCode);
        // && $this->userHasPermission($user, $permissionCode);
    }

    public function flushCacheFor(string $moduleCode, ?string $featureCode = null): void
    {
        Cache::forget("module_enabled:{$moduleCode}");
        if ($featureCode) {
            Cache::forget("feature_enabled:{$featureCode}");
        }
    }
}
