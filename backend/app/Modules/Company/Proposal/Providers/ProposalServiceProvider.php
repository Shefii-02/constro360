<?php

declare(strict_types=1);

namespace App\Modules\Company\Proposal\Providers;

use App\Modules\Company\Proposal\Repositories\Contracts\ProposalRepositoryInterface;
use App\Modules\Company\Proposal\Repositories\ProposalRepository;
use App\Modules\Company\Shared\Http\Middleware\CheckFeatureAccess;
use Illuminate\Routing\Router;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

final class ProposalServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(ProposalRepositoryInterface::class, ProposalRepository::class);
    }

    public function boot(): void
    {
        /** @var Router $router */
        $router = $this->app['router'];
        $router->aliasMiddleware('feature', CheckFeatureAccess::class);

        Route::prefix('api/company/proposals')
            ->name('company.proposals.')
            ->group(__DIR__.'/../routes/api.php');
    }
}
