<?php

declare(strict_types=1);

namespace App\Modules\Company\HR\Providers;

use App\Modules\Company\Shared\Http\Middleware\CheckFeatureAccess;
use Illuminate\Routing\Router;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

final class HRServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        /** @var Router $router */
        $router = $this->app['router'];
        $router->aliasMiddleware('feature', CheckFeatureAccess::class);
        $router->aliasMiddleware('hr.admin', \App\Modules\Company\HR\Http\Middleware\HrAdmin::class);

        Route::prefix('api/company/hr')->name('company.hr.')->group(__DIR__.'/../routes/api.php');
    }
}
