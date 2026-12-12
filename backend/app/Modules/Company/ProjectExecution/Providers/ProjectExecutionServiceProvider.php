<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Providers;

use App\Modules\Company\ProjectExecution\Repositories\Contracts\ProjectRepositoryInterface;
use App\Modules\Company\ProjectExecution\Repositories\Contracts\TaskRepositoryInterface;
use App\Modules\Company\ProjectExecution\Repositories\ProjectRepository;
use App\Modules\Company\ProjectExecution\Repositories\TaskRepository;
use App\Modules\Company\Shared\Http\Middleware\CheckFeatureAccess;
use Illuminate\Routing\Router;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

final class ProjectExecutionServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(ProjectRepositoryInterface::class, ProjectRepository::class);
        $this->app->bind(TaskRepositoryInterface::class, TaskRepository::class);
    }

    public function boot(): void
    {
        /** @var Router $router */
        $router = $this->app['router'];
        $router->aliasMiddleware('feature', CheckFeatureAccess::class);

        Route::prefix('api/company/projects')
            ->name('company.projects.')
            ->group(__DIR__.'/../routes/api.php');
    }
}
