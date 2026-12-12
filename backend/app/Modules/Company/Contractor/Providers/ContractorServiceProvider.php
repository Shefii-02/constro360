<?php

declare(strict_types=1);

namespace App\Modules\Company\Contractor\Providers;

use App\Modules\Company\Contractor\Repositories\ContractorRepository;
use App\Modules\Company\Contractor\Repositories\Contracts\ContractorRepositoryInterface;
use App\Modules\Company\Shared\Http\Middleware\CheckFeatureAccess;
use Illuminate\Routing\Router;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

final class ContractorServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(ContractorRepositoryInterface::class, ContractorRepository::class);
    }

    public function boot(): void
    {
        /** @var Router $router */
        $router = $this->app['router'];
        $router->aliasMiddleware('feature', CheckFeatureAccess::class);

        Route::prefix('api/company/contractors')
            ->name('company.contractors.')
            ->group(__DIR__.'/../routes/api.php');
    }
}
