<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Routing\Middleware\SubstituteBindings;


return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        api: __DIR__ . '/../routes/api.php',
        web: __DIR__ . '/../routes/web.php',
        commands: __DIR__ . '/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        //
        $middleware->api(prepend: [
            \Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful::class,
        ]);
        $middleware->api(append: [
            SubstituteBindings::class,
        ]);
    })
    ->withProviders(
        require __DIR__ . '/providers.php'
    )
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn(Request $request) => $request->is('api/*'),
        );

        // Never leak SQL, bindings or table names to API clients, even with APP_DEBUG on.
        $exceptions->render(function (\Illuminate\Database\QueryException $e, Request $request) {
            if (! $request->is('api/*')) {
                return null;
            }
            report($e);

            return response()->json(['message' => 'The request could not be completed. Please check the values and try again.'], 500);
        });
    })->create();
