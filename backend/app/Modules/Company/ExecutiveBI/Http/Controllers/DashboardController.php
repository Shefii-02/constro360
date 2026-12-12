<?php

declare(strict_types=1);

namespace App\Modules\Company\ExecutiveBI\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\ExecutiveBI\Services\CeoDashboardService;
use App\Modules\Company\ExecutiveBI\Services\CfoDashboardService;
use App\Modules\Company\ExecutiveBI\Services\ExecutiveOverviewService;
use App\Modules\Company\ExecutiveBI\Services\HomeDashboardService;
use App\Modules\Company\ExecutiveBI\Services\RoleDashboardService;
use App\Modules\Company\ExecutiveBI\Services\OperationsDashboardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class DashboardController extends Controller
{
    public function __construct(
        private readonly CeoDashboardService $ceo,
        private readonly CfoDashboardService $cfo,
        private readonly OperationsDashboardService $ops,
        private readonly ExecutiveOverviewService $overview,
        private readonly HomeDashboardService $home,
        private readonly RoleDashboardService $roles,
    ) {}

    public function ceo(): JsonResponse
    {
        return response()->json($this->ceo->summary());
    }

    public function cfo(): JsonResponse
    {
        return response()->json($this->cfo->summary());
    }

    public function operations(): JsonResponse
    {
        return response()->json($this->ops->summary());
    }

    public function overview(Request $request): JsonResponse
    {
        return response()->json(['data' => $this->overview->build(
            $request->integer('project_id') ?: null,
            (int) $request->query('months', 12),
        )]);
    }

    public function home(Request $request): JsonResponse
    {
        return response()->json(['data' => $this->home->build($request->user())]);
    }

    public function siteEngineer(Request $request): JsonResponse
    {
        return response()->json(['data' => $this->roles->siteEngineer($request->user(), $request->integer('project_id') ?: null)]);
    }

    public function projectManager(Request $request): JsonResponse
    {
        return response()->json(['data' => $this->roles->projectManager($request->user(), $request->integer('project_id') ?: null)]);
    }
}
