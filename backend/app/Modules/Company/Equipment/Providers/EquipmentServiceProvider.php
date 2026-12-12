<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Providers;

use App\Modules\Company\Equipment\Repositories\Contracts\EquipmentRateRepositoryInterface;
use App\Modules\Company\Equipment\Repositories\Contracts\EquipmentRepositoryInterface;
use App\Modules\Company\Equipment\Repositories\EquipmentRateRepository;
use App\Modules\Company\Equipment\Repositories\EquipmentRepository;
use App\Modules\Company\Shared\Http\Middleware\CheckFeatureAccess;
use Illuminate\Routing\Router;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

final class EquipmentServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(EquipmentRepositoryInterface::class, EquipmentRepository::class);
         $this->app->bind(EquipmentRateRepositoryInterface::class, EquipmentRateRepository::class);
    }

    public function boot(): void
    {
        /** @var Router $router */
        $router = $this->app['router'];
        $router->aliasMiddleware('feature', CheckFeatureAccess::class);

        Route::prefix('api/company/equipment')
            ->name('company.equipment.')
            ->group(__DIR__.'/../routes/api.php');

        Route::prefix('api/company/equipment-ops')
            ->name('company.equipment-ops.')
            ->group(__DIR__.'/../routes/operations.php');
    }
}
