<?php

declare(strict_types=1);

use App\Modules\Company\AI\Http\Controllers\AiConfigController;
use App\Modules\Company\AI\Http\Controllers\AiController;
use Illuminate\Support\Facades\Route;

/* AI assistant — mounted at /api/company/ai. Any signed-in user; every tool is read-only and role-gated. */
Route::middleware(['api', 'auth:sanctum', 'throttle:40,1'])->group(function () {
    Route::get('/status', [AiController::class, 'status']);
    Route::post('/chat', [AiController::class, 'chat']);

    // provider settings (admin only; enforced in the controller)
    Route::get('/config', [AiConfigController::class, 'index']);
    Route::put('/config/{provider}', [AiConfigController::class, 'update'])->whereIn('provider', ['claude', 'gemini', 'openai', 'custom']);
    Route::post('/config/active', [AiConfigController::class, 'activate']);
    Route::post('/config/{provider}/test', [AiConfigController::class, 'test'])->whereIn('provider', ['claude', 'gemini', 'openai', 'custom']);
});
