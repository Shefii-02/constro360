<?php

declare(strict_types=1);

namespace App\Modules\Company\AI\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\AI\Services\AiAgentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class AiController extends Controller
{
    public function __construct(private readonly AiAgentService $agent) {}

    public function status(): JsonResponse
    {
        return response()->json(['mode' => $this->agent->mode(), 'model' => $this->agent->modelName()]);
    }

    public function chat(Request $request): JsonResponse
    {
        $d = $request->validate([
            'message' => 'required|string|max:4000',
            'history' => 'nullable|array|max:24',
            'history.*.role' => 'required_with:history|in:user,assistant',
            'history.*.content' => 'required_with:history|string|max:6000',
            'language' => 'nullable|string|max:20',
            'voice' => 'sometimes|boolean',
        ]);

        return response()->json($this->agent->reply($request->user(), $d['message'], $d['history'] ?? [], $d['language'] ?? null, (bool) ($d['voice'] ?? false)));
    }
}
