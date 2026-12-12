<?php

declare(strict_types=1);

namespace App\Modules\Company\Finance\Providers;

use App\Modules\Company\Finance\Repositories\Contracts\InvoiceRepositoryInterface;
use App\Modules\Company\Finance\Repositories\InvoiceRepository;
use App\Modules\Company\Shared\Http\Middleware\CheckFeatureAccess;
use Illuminate\Routing\Router;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

final class FinanceServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(InvoiceRepositoryInterface::class, InvoiceRepository::class);
    }

    public function boot(): void
    {
        /** @var Router $router */
        $router = $this->app['router'];
        $router->aliasMiddleware('feature', CheckFeatureAccess::class);

        Route::prefix('api/company/finance')
            ->name('company.finance.')
            ->group(__DIR__.'/../routes/api.php');
    }
}
