<?php

declare(strict_types=1);

namespace App\Modules\Company\Mobile\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Mobile\DTOs\DprDTO;
use App\Modules\Company\Mobile\Http\Requests\StoreDprRequest;
use App\Modules\Company\Mobile\Http\Resources\DprResource;
use App\Modules\Company\Mobile\Models\DailyProgressReport;
use App\Modules\Company\Mobile\Services\DprService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

final class DprController extends Controller
{
    public function __construct(private readonly DprService $service) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $f = $request->validate([
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        return DprResource::collection(
            DailyProgressReport::query()
                ->with('submittedBy:id,name')
                ->withCount(['materials', 'hindrances', 'media'])
                ->when($f['project_id'] ?? null, fn ($q, $id) => $q->where('project_id', $id))
                ->when($f['from'] ?? null, fn ($q, $d) => $q->whereDate('report_date', '>=', $d))
                ->when($f['to'] ?? null, fn ($q, $d) => $q->whereDate('report_date', '<=', $d))
                ->orderByDesc('report_date')->orderByDesc('id')
                ->paginate((int) ($f['per_page'] ?? 20))
        );
    }

    public function show(DailyProgressReport $dpr): DprResource
    {
        return new DprResource($dpr->load(['submittedBy:id,name', 'materials', 'hindrances', 'media']));
    }

    /** Suggestions for the form: who was on site and what stock was consumed that day. */
    public function prefill(Request $request): JsonResponse
    {
        $f = $request->validate([
            'project_id' => ['required', 'integer', 'exists:projects,id'],
            'date' => ['required', 'date', 'before_or_equal:today'],
        ]);

        $labour = DB::table('attendance')->whereNull('deleted_at')
            ->where('project_id', $f['project_id'])->whereDate('date', $f['date'])
            ->whereIn('status', ['present', 'half_day'])->distinct()->count('labourer_id');

        $materials = DB::table('stock_transactions as t')
            ->join('material_master as m', 'm.id', '=', 't.material_id')
            ->whereNull('t.deleted_at')->where('t.type', 'consumption')
            ->where('t.project_id', $f['project_id'])->whereDate('t.transacted_at', $f['date'])
            ->groupBy('m.id', 'm.name', 'm.unit')
            ->get(['m.id as material_id', 'm.name', 'm.unit', DB::raw('SUM(t.quantity) as quantity')]);

        return response()->json(['data' => [
            'labour_count' => $labour,
            'materials' => $materials,
            'already_submitted' => DailyProgressReport::where('project_id', $f['project_id'])->whereDate('report_date', $f['date'])->where('submitted_by', $request->user()->id)->exists(),
        ]]);
    }

    public function store(StoreDprRequest $request): JsonResponse
    {
        $dpr = $this->service->submit(DprDTO::fromArray($request->validated()), $request->user());

        return (new DprResource($dpr))->response()->setStatusCode(201);
    }
}
