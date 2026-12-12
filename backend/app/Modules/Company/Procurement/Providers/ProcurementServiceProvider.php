<?php

declare(strict_types=1);

namespace App\Modules\Company\Procurement\Providers;

use App\Modules\Company\Procurement\Repositories\Contracts\PurchaseOrderRepositoryInterface;
use App\Modules\Company\Procurement\Repositories\PurchaseOrderRepository;
use App\Modules\Company\Shared\Http\Middleware\CheckFeatureAccess;
use Illuminate\Routing\Router;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

final class ProcurementServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(PurchaseOrderRepositoryInterface::class, PurchaseOrderRepository::class);
    }

    public function boot(): void
    {
        /** @var Router $router */
        $router = $this->app['router'];
        $router->aliasMiddleware('feature', CheckFeatureAccess::class);

        Route::prefix('api/company/procurement')
            ->name('company.procurement.')
            ->group(__DIR__.'/../routes/api.php');
    }
}
