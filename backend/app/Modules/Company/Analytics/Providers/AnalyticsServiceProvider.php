<?php

declare(strict_types=1);

namespace App\Modules\Company\Analytics\Providers;

use App\Modules\Company\Shared\Http\Middleware\CheckFeatureAccess;
use Illuminate\Routing\Router;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

/**
 * No repository bindings — this module has no repositories, since it
 * never writes through its own persistence layer (AnalyticsSnapshot is
 * created directly by SnapshotService, which is simple enough not to
 * warrant a repository interface).
 */
final class AnalyticsServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        /** @var Router $router */
        $router = $this->app['router'];
        $router->aliasMiddleware('feature', CheckFeatureAccess::class);

        Route::prefix('api/company/analytics')
            ->name('company.analytics.')
            ->group(__DIR__.'/../routes/api.php');
    }
}
