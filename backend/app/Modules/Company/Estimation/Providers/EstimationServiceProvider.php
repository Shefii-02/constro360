<?php

declare(strict_types=1);

namespace App\Modules\Company\Estimation\Providers;

use App\Modules\Company\Estimation\Repositories\BoqRepository;
use App\Modules\Company\Estimation\Repositories\BudgetRepository;
use App\Modules\Company\Estimation\Repositories\Contracts\BoqRepositoryInterface;
use App\Modules\Company\Estimation\Repositories\Contracts\BudgetRepositoryInterface;
use App\Modules\Company\Shared\Http\Middleware\CheckFeatureAccess;
use Illuminate\Routing\Router;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

/**
 * Same shape as CRMServiceProvider — this is the copy-paste pattern from
 * the README applied to a second module.
 */
final class EstimationServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(BoqRepositoryInterface::class, BoqRepository::class);
        $this->app->bind(BudgetRepositoryInterface::class, BudgetRepository::class);
    }

    public function boot(): void
    {
        /** @var Router $router */
        $router = $this->app['router'];
        $router->aliasMiddleware('feature', CheckFeatureAccess::class); // idempotent if CRM already aliased it

        Route::prefix('api/company/estimation')
            ->name('company.estimation.')
            ->group(__DIR__.'/../routes/api.php');
    }
}
