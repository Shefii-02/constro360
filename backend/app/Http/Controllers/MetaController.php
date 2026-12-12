<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\Module;
use App\Models\ModuleFeature;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Backs the exact shape `useFeatureFlag()` and `featureAccessSlice`
 * (frontend/src/modules/company/shared) expect — the frontend half of
 * this was built first, this closes the loop with the actual endpoint.
 */
final class MetaController extends Controller
{
    public function featureFlags(Request $request): JsonResponse
    {
        $user = $request->user();

        $modules = Module::query()->pluck('is_enabled', 'code');

        $features = ModuleFeature::query()->pluck('is_enabled', 'code');

        $permissions = $user->roles()->with('permissions')->get()
            ->pluck('permissions')->flatten()->pluck('code')->unique()->values();

        return response()->json([
            'modules' => $modules,
            'features' => $features,
            'permissions' => $permissions,
        ]);
    }
}
