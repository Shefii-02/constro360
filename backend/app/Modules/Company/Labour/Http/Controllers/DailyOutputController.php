<?php

declare(strict_types=1);

namespace App\Modules\Company\Labour\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Labour\Http\Requests\StoreDailyOutputRequest;
use App\Modules\Company\Labour\Models\DailyOutput;
use Illuminate\Http\JsonResponse;

final class DailyOutputController extends Controller
{
    public function store(StoreDailyOutputRequest $request): JsonResponse
    {
        $output = DailyOutput::query()->create($request->validated());

        return response()->json($output, 201);
    }
}
