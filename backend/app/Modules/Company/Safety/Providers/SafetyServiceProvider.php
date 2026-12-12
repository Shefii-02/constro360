<?php

declare(strict_types=1);

namespace App\Modules\Company\Safety\Providers;

use App\Modules\Company\Shared\Http\Middleware\CheckFeatureAccess;
use Illuminate\Routing\Router;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

final class SafetyServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        /** @var Router $router */
        $router = $this->app['router'];
        $router->aliasMiddleware('feature', CheckFeatureAccess::class);

        Route::prefix('api/company/safety')
            ->name('company.safety.')
            ->group(__DIR__.'/../routes/api.php');
    }
}
