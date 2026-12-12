<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\Providers;

use App\Modules\Company\Quality\Repositories\Contracts\InspectionRepositoryInterface;
use App\Modules\Company\Quality\Repositories\InspectionRepository;
use App\Modules\Company\Shared\Http\Middleware\CheckFeatureAccess;
use Illuminate\Routing\Router;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

final class QualityServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(InspectionRepositoryInterface::class, InspectionRepository::class);
    }

    public function boot(): void
    {
        /** @var Router $router */
        $router = $this->app['router'];
        $router->aliasMiddleware('feature', CheckFeatureAccess::class);

        Route::prefix('api/company/quality')
            ->name('company.quality.')
            ->group(__DIR__.'/../routes/api.php');
    }
}
