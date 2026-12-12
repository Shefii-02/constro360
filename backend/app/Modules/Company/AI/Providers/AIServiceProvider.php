<?php

declare(strict_types=1);

namespace App\Modules\Company\AI\Providers;

use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

final class AIServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        Route::prefix('api/company/ai')->name('company.ai.')->group(__DIR__.'/../routes/api.php');
    }
}
