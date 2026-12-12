<?php

declare(strict_types=1);

namespace App\Modules\Company\Vendor\Providers;

use App\Modules\Company\Shared\Http\Middleware\CheckFeatureAccess;
use App\Modules\Company\Vendor\Repositories\Contracts\RfqRepositoryInterface;
use App\Modules\Company\Vendor\Repositories\Contracts\VendorRepositoryInterface;
use App\Modules\Company\Vendor\Repositories\RfqRepository;
use App\Modules\Company\Vendor\Repositories\VendorRepository;
use Illuminate\Routing\Router;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

final class VendorServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(VendorRepositoryInterface::class, VendorRepository::class);
        $this->app->bind(RfqRepositoryInterface::class, RfqRepository::class);
    }

    public function boot(): void
    {
        /** @var Router $router */
        $router = $this->app['router'];
        $router->aliasMiddleware('feature', CheckFeatureAccess::class);

        Route::prefix('api/company/vendors')
            ->name('company.vendors.')
            ->group(__DIR__.'/../routes/api.php');
    }
}
