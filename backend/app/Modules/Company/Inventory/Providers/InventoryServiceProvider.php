<?php

declare(strict_types=1);

namespace App\Modules\Company\Inventory\Providers;

use App\Modules\Company\Inventory\Repositories\Contracts\MaterialRepositoryInterface;
use App\Modules\Company\Inventory\Repositories\MaterialRepository;
use App\Modules\Company\Shared\Http\Middleware\CheckFeatureAccess;
use Illuminate\Routing\Router;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

final class InventoryServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(MaterialRepositoryInterface::class, MaterialRepository::class);
    }

    public function boot(): void
    {
        /** @var Router $router */
        $router = $this->app['router'];
        $router->aliasMiddleware('feature', CheckFeatureAccess::class);

        Route::prefix('api/company/inventory')
            ->name('company.inventory.')
            ->group(__DIR__.'/../routes/api.php');
    }
}
