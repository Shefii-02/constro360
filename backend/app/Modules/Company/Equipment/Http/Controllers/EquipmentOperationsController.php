<?php

declare(strict_types=1);

namespace App\Modules\Company\Equipment\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Equipment\Models\EquipmentAsset;
use App\Modules\Company\Equipment\Models\EquipmentFuelLog;
use App\Modules\Company\Equipment\Models\EquipmentOperator;
use App\Modules\Company\Equipment\Models\EquipmentUsageLog;
use App\Modules\Company\Equipment\Models\MaintenanceRecord;
use App\Modules\Company\Equipment\Models\MaintenanceSchedule;
use App\Modules\Company\Equipment\Services\EquipmentOperationsService;
use App\Modules\Company\Equipment\Services\EquipmentReportService;
use App\Modules\Company\Equipment\Services\MaintenanceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Equipment operations: overview, operators, usage & fuel logs,
 * preventive schedules, maintenance/breakdown jobs and cost reports.
 */
final class EquipmentOperationsController extends Controller
{
    public function __construct(
        private readonly EquipmentOperationsService $ops,
        private readonly MaintenanceService $maintenance,
        private readonly EquipmentReportService $reports,
    ) {}

    /** Fleet board: every machine with its project, operator and open jobs. */
    public function fleet(Request $request): JsonResponse
    {
        $assets = EquipmentAsset::query()
            ->when($request->query('status'), fn ($q, $s) => $q->where('status', $s))
            ->when($request->query('search'), fn ($q, $s) => $q->where(fn ($w) => $w
                ->where('name', 'like', "%{$s}%")->orWhere('code', 'like', "%{$s}%")->orWhere('registration_no', 'like', "%{$s}%")))
            ->orderBy('code')->get();

        $ids = $assets->pluck('id');
        $assignments = $this->currentProjects($ids);
        $operators = EquipmentOperator::query()->whereIn('equipment_id', $ids)->whereNull('to_date')->get()->keyBy('equipment_id');
        $openJobs = MaintenanceRecord::query()->whereIn('equipment_id', $ids)->where('status', '!=', 'completed')
            ->selectRaw('equipment_id, COUNT(*) as n')->groupBy('equipment_id')->pluck('n', 'equipment_id');

        return response()->json(['data' => $assets->map(fn ($a) => [
            'id' => $a->id,
            'code' => $a->code,
            'name' => $a->name,
            'registration_no' => $a->registration_no,
            'make_model' => $a->make_model,
            'ownership_type' => $a->ownership_type,
            'status' => $a->status,
            'fuel_type' => $a->fuel_type,
            'meter_unit' => $a->meter_unit,
            'current_meter' => $a->current_meter,
            'project' => $assignments[$a->id] ?? null,
            'operator' => isset($operators[$a->id]) ? ['name' => $operators[$a->id]->operator_name, 'licence_no' => $operators[$a->id]->licence_no] : null,
            'open_jobs' => (int) ($openJobs[$a->id] ?? 0),
        ])]);
    }

    public function updateDetails(Request $request, EquipmentAsset $equipment): JsonResponse
    {
        $equipment->update($request->validate([
            'registration_no' => ['nullable', 'string', 'max:30'],
            'make_model' => ['nullable', 'string', 'max:150'],
            'manufacture_year' => ['nullable', 'integer', 'min:1950', 'max:'.(now()->year + 1)],
            'purchase_date' => ['nullable', 'date'],
            'purchase_cost' => ['nullable', 'numeric', 'min:0'],
            'fuel_type' => ['sometimes', 'in:diesel,petrol,electric,none'],
            'meter_unit' => ['sometimes', 'in:hours,km'],
            'current_meter' => ['sometimes', 'numeric', 'min:0'],
        ]));

        return response()->json(['data' => $equipment]);
    }

    // ------------------------------------------------------------ operators

    public function operators(EquipmentAsset $equipment): JsonResponse
    {
        return response()->json(['data' => EquipmentOperator::query()->where('equipment_id', $equipment->id)->latest('from_date')->get()]);
    }

    public function assignOperator(Request $request, EquipmentAsset $equipment): JsonResponse
    {
        $data = $request->validate([
            'labourer_id' => ['nullable', 'integer', 'exists:labourers,id'],
            'operator_name' => ['required', 'string', 'max:150'],
            'licence_no' => ['nullable', 'string', 'max:60'],
            'from_date' => ['required', 'date'],
        ]);

        return response()->json(['data' => $this->ops->assignOperator($equipment, $data)], 201);
    }

    // ------------------------------------------------------------ usage & fuel

    public function usageLogs(Request $request): JsonResponse
    {
        $logs = EquipmentUsageLog::query()->with(['equipment:id,code,name,meter_unit', 'project:id,name'])
            ->when($request->query('equipment_id'), fn ($q, $id) => $q->where('equipment_id', $id))
            ->when($request->query('project_id'), fn ($q, $id) => $q->where('project_id', $id))
            ->latest('log_date')->latest('id')->paginate(30);

        return response()->json($logs);
    }

    public function logUsage(Request $request, EquipmentAsset $equipment): JsonResponse
    {
        $data = $request->validate([
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
            'log_date' => ['required', 'date', 'before_or_equal:today'],
            'start_meter' => ['nullable', 'numeric', 'min:0'],
            'end_meter' => ['required', 'numeric', 'min:0'],
            'idle_hours' => ['nullable', 'numeric', 'min:0', 'max:24'],
            'operator_name' => ['nullable', 'string', 'max:150'],
            'work_description' => ['nullable', 'string', 'max:500'],
        ]);

        return response()->json(['data' => $this->ops->logUsage($equipment, $data, $request->user())], 201);
    }

    public function fuelLogs(Request $request): JsonResponse
    {
        $logs = EquipmentFuelLog::query()->with(['equipment:id,code,name', 'project:id,name'])
            ->when($request->query('equipment_id'), fn ($q, $id) => $q->where('equipment_id', $id))
            ->when($request->query('project_id'), fn ($q, $id) => $q->where('project_id', $id))
            ->latest('log_date')->latest('id')->paginate(30);

        return response()->json($logs);
    }

    public function logFuel(Request $request, EquipmentAsset $equipment): JsonResponse
    {
        $data = $request->validate([
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
            'log_date' => ['required', 'date', 'before_or_equal:today'],
            'quantity' => ['required', 'numeric', 'gt:0', 'max:2000'],
            'rate' => ['required', 'numeric', 'gt:0'],
            'meter_reading' => ['nullable', 'numeric', 'min:0'],
            'vendor' => ['nullable', 'string', 'max:150'],
        ]);

        return response()->json(['data' => $this->ops->logFuel($equipment, $data, $request->user())], 201);
    }

    // ------------------------------------------------------------ maintenance

    public function schedules(Request $request): JsonResponse
    {
        return response()->json(['data' => MaintenanceSchedule::query()->with('equipment:id,code,name,current_meter,meter_unit')
            ->when($request->query('equipment_id'), fn ($q, $id) => $q->where('equipment_id', $id))
            ->orderBy('equipment_id')->get()]);
    }

    public function storeSchedule(Request $request, EquipmentAsset $equipment): JsonResponse
    {
        $data = $request->validate([
            'task' => ['required', 'string', 'max:200'],
            'interval_type' => ['required', 'in:days,meter'],
            'interval_value' => ['required', 'integer', 'min:1'],
            'last_done_date' => ['nullable', 'date', 'before_or_equal:today'],
            'last_done_meter' => ['nullable', 'numeric', 'min:0'],
        ]);

        return response()->json(['data' => $this->maintenance->createSchedule($equipment, $data)], 201);
    }

    public function due(Request $request): JsonResponse
    {
        return response()->json(['data' => $this->maintenance->due(
            (int) $request->integer('days', 7),
            (float) $request->input('meter_window', 50),
        )]);
    }

    public function jobs(Request $request): JsonResponse
    {
        $jobs = MaintenanceRecord::query()->with(['equipment:id,code,name', 'schedule:id,task', 'reporter:id,name'])
            ->when($request->query('equipment_id'), fn ($q, $id) => $q->where('equipment_id', $id))
            ->when($request->query('status'), fn ($q, $s) => $s === 'active' ? $q->where('status', '!=', 'completed') : $q->where('status', $s))
            ->when($request->query('type'), fn ($q, $t) => $q->where('type', $t))
            ->latest('reported_at')->paginate(30);

        return response()->json($jobs);
    }

    public function raiseJob(Request $request, EquipmentAsset $equipment): JsonResponse
    {
        $data = $request->validate([
            'type' => ['required', 'in:preventive,corrective,breakdown'],
            'maintenance_schedule_id' => ['nullable', 'integer', 'exists:maintenance_schedules,id'],
            'description' => ['required', 'string', 'max:5000'],
            'reported_at' => ['nullable', 'date', 'before_or_equal:now'],
            'meter_reading' => ['nullable', 'numeric', 'min:0'],
            'vendor' => ['nullable', 'string', 'max:150'],
        ]);

        return response()->json(['data' => $this->maintenance->raise($equipment, $data, $request->user())], 201);
    }

    public function startJob(MaintenanceRecord $job): JsonResponse
    {
        return response()->json(['data' => $this->maintenance->start($job)]);
    }

    public function completeJob(Request $request, MaintenanceRecord $job): JsonResponse
    {
        $data = $request->validate([
            'work_done' => ['required', 'string', 'max:5000'],
            'labour_cost' => ['nullable', 'numeric', 'min:0'],
            'parts_cost' => ['nullable', 'numeric', 'min:0'],
            'vendor' => ['nullable', 'string', 'max:150'],
            'completed_at' => ['nullable', 'date', 'before_or_equal:now'],
        ]);

        return response()->json(['data' => $this->maintenance->complete($job, $data)]);
    }

    // ------------------------------------------------------------ reports

    public function utilization(Request $request): JsonResponse
    {
        $data = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
        ]);
        $to = $data['to'] ?? now()->toDateString();
        $from = $data['from'] ?? now()->subDays(29)->toDateString();

        return response()->json([
            'period' => ['from' => $from, 'to' => $to, 'shift_hours' => EquipmentReportService::SHIFT_HOURS],
            'data' => $this->reports->utilization($from, $to, isset($data['project_id']) ? (int) $data['project_id'] : null),
        ]);
    }

    /**
     * Current project per asset, keyed by equipment id.
     *
     * @return array<int, array{id:int, name:string}>
     */
    private function currentProjects(\Illuminate\Support\Collection $ids): array
    {
        return DB::table('equipment_assignments as a')
            ->join('projects as p', 'p.id', '=', 'a.project_id')
            ->whereIn('a.equipment_id', $ids)->whereNull('a.assigned_to_date')->whereNull('a.deleted_at')
            ->get(['a.equipment_id', 'p.id', 'p.name'])
            ->mapWithKeys(fn ($r) => [$r->equipment_id => ['id' => $r->id, 'name' => $r->name]])
            ->all();
    }
}
