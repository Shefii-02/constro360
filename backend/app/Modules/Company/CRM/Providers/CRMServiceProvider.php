<?php

declare(strict_types=1);

namespace App\Modules\Company\CRM\Providers;

use App\Modules\Company\CRM\Repositories\ClientRepository;
use App\Modules\Company\CRM\Repositories\Contracts\ClientRepositoryInterface;
use App\Modules\Company\CRM\Repositories\Contracts\LeadRepositoryInterface;
use App\Modules\Company\CRM\Repositories\LeadRepository;
use App\Modules\Company\Shared\Http\Middleware\CheckFeatureAccess;
use Illuminate\Routing\Router;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

/**
 * Entry point for the whole CRM module. Registering this ONE provider in
 * config/app.php (or bootstrap/providers.php on Laravel 11) wires up:
 *   - repository interface bindings
 *   - route middleware alias
 *   - module routes, prefixed and namespaced
 *
 * Every other module (Estimation, Procurement, ...) gets its own
 * {Module}ServiceProvider following this exact same shape — that's what
 * makes the pattern copy-paste reusable across modules and across projects.
 */
final class CRMServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(LeadRepositoryInterface::class, LeadRepository::class);
        $this->app->bind(ClientRepositoryInterface::class, ClientRepository::class);
    }

    public function boot(): void
    {
        /** @var Router $router */
        $router = $this->app['router'];
        $router->aliasMiddleware('feature', CheckFeatureAccess::class);

        Route::prefix('api/company/crm')
            ->name('company.crm.')
            ->group(__DIR__.'/../routes/api.php');
    }
}
