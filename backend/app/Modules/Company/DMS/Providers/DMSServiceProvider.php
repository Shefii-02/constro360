<?php

declare(strict_types=1);

namespace App\Modules\Company\DMS\Providers;

use App\Modules\Company\DMS\Repositories\Contracts\DocumentRepositoryInterface;
use App\Modules\Company\DMS\Repositories\DocumentRepository;
use App\Modules\Company\Shared\Http\Middleware\CheckFeatureAccess;
use Illuminate\Routing\Router;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

final class DMSServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(DocumentRepositoryInterface::class, DocumentRepository::class);
    }

    public function boot(): void
    {
        /** @var Router $router */
        $router = $this->app['router'];
        $router->aliasMiddleware('feature', CheckFeatureAccess::class);

        Route::prefix('api/company/dms')
            ->name('company.dms.')
            ->group(__DIR__.'/../routes/api.php');
    }
}
