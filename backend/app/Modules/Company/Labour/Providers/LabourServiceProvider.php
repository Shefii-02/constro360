<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Providers;

use App\Modules\Company\Labour\Repositories\Contracts\LabourerRepositoryInterface;
use App\Modules\Company\Labour\Repositories\Contracts\LabourTypeRepositoryInterface;
use App\Modules\Company\Labour\Repositories\Contracts\SkillCategoryRepositoryInterface;
use App\Modules\Company\Labour\Repositories\LabourerRepository;
use App\Modules\Company\Labour\Repositories\LabourTypeRepository;
use App\Modules\Company\Labour\Repositories\SkillCategoryRepository;
use App\Modules\Company\Shared\Http\Middleware\CheckFeatureAccess;
use Illuminate\Routing\Router;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;
use App\Modules\Company\Labour\Repositories\LabourRateRepository;
use App\Modules\Company\Labour\Repositories\Contracts\LabourRateRepositoryInterface;


final class LabourServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(LabourerRepositoryInterface::class, LabourerRepository::class);
        $this->app->bind(
            SkillCategoryRepositoryInterface::class,
            SkillCategoryRepository::class
        );
        $this->app->bind(
            LabourTypeRepositoryInterface::class,
            LabourTypeRepository::class
        );
        $this->app->bind(
        LabourRateRepositoryInterface::class,
        LabourRateRepository::class
    );
    }

    public function boot(): void
    {
        /** @var Router $router */
        $router = $this->app['router'];
        $router->aliasMiddleware('feature', CheckFeatureAccess::class);

        Route::prefix('api/company/labour')
            ->name('company.labour.')
            ->group(__DIR__ . '/../routes/api.php');
    }
}
