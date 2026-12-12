<?php

declare(strict_types=1);

namespace App\Modules\Company\ApprovalWorkflow\Providers;

use App\Modules\Company\ApprovalWorkflow\Repositories\Contracts\WorkflowRepositoryInterface;
use App\Modules\Company\ApprovalWorkflow\Repositories\WorkflowRepository;
use App\Modules\Company\Shared\Http\Middleware\CheckFeatureAccess;
use Illuminate\Routing\Router;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

final class ApprovalWorkflowServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(WorkflowRepositoryInterface::class, WorkflowRepository::class);
    }

    public function boot(): void
    {
        /** @var Router $router */
        $router = $this->app['router'];
        $router->aliasMiddleware('feature', CheckFeatureAccess::class);

        $this->commands([\App\Modules\Company\ApprovalWorkflow\Console\ProcessApprovals::class]);
        $this->app->booted(fn () => $this->app->make(\Illuminate\Console\Scheduling\Schedule::class)->command('approvals:process')->hourly()->withoutOverlapping());

        Route::prefix('api/company/approval-workflows')
            ->name('company.approval-workflows.')
            ->group(__DIR__.'/../routes/api.php');
    }
}
