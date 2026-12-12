<?php

declare(strict_types=1);

namespace App\Modules\Company\Mobile\Providers;

use App\Modules\Company\Shared\Http\Middleware\CheckFeatureAccess;
use Illuminate\Routing\Router;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

final class MobileServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        /** @var Router $router */
        $router = $this->app['router'];
        $router->aliasMiddleware('feature', CheckFeatureAccess::class);

        Route::prefix('api/company/mobile')
            ->name('company.mobile.')
            ->group(__DIR__.'/../routes/api.php');
    }
}
