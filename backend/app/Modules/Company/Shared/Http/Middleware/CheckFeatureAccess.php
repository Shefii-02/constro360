<?php

declare(strict_types=1);

namespace App\Modules\Company\Shared\Http\Middleware;

use App\Modules\Company\Shared\Services\FeatureAccessService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Promoted here from CRM's own copy so every module registers the SAME
 * middleware class under the SAME 'feature' alias instead of each module
 * shipping a near-identical copy. Any module's {Module}ServiceProvider can
 * alias it — re-aliasing the same name in multiple providers is harmless.
 *
 * Usage in routes:
 *   ->middleware('feature:CRM,LEAD_CREATION,CRM.LEAD_CREATION.view')
 *   ->middleware('feature:ESTIMATION,BOQ_PREPARATION,ESTIMATION.BOQ_PREPARATION.view')
 */
final class CheckFeatureAccess
{
    public function __construct(private readonly FeatureAccessService $access) {}

    public function handle(Request $request, Closure $next, ?string $moduleCode = null, string $featureCode = "true", ?string $permissionCode = null): Response
    {
        $user = $request->user();

        if (! $user || ! $this->access->canAccess($user, $moduleCode, $featureCode, $permissionCode)) {
            return response()->json([
                'message' => 'This feature is not enabled for your account or you do not have permission to use it.',
                'error' => 'feature_not_enabled',
            ], 403);
        }

        return $next($request);
    }
}
