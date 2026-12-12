<?php

declare(strict_types=1);

namespace App\Modules\Company\HR\Http\Middleware;

use App\Modules\Company\HR\Support\Hr;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Allows Super Admin / CEO / HR Manager only. */
final class HrAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->user() || ! Hr::isAdmin($request->user())) {
            return response()->json(['message' => 'HR admin access required.'], 403);
        }

        return $next($request);
    }
}
