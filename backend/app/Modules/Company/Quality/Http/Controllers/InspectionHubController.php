<?php

declare(strict_types=1);

namespace App\Modules\Company\Quality\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\Quality\Support\Qms;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** Scheduling, running (scored) and reviewing inspections across projects. */
final class InspectionHubController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $q = DB::table('inspections as i')->whereNull('i.deleted_at')
            ->leftJoin('projects as p', 'p.id', '=', 'i.project_id')->leftJoin('checklists as c', 'c.id', '=', 'i.checklist_id')->leftJoin('users as u', 'u.id', '=', 'i.inspector_id')
            ->when($request->query('project_id'), fn ($b, $v) => $b->where('i.project_id', $v))
            ->when($request->query('type'), fn ($b, $v) => $b->where('i.type', $v))
            ->when($request->query('status'), fn ($b, $v) => $v === 'overdue' ? $b->where('i.status', '!=', 'completed')->whereDate('i.inspection_date', '<', now()) : $b->where('i.status', $v))
            ->when($request->query('result'), fn ($b, $v) => $b->where('i.result', $v))
            ->when($request->query('from'), fn ($b, $v) => $b->whereDate('i.inspection_date', '>=', $v))
            ->when($request->query('to'), fn ($b, $v) => $b->whereDate('i.inspection_date', '<=', $v))
            ->when($request->query('search'), fn ($b, $s) => $b->where(fn ($w) => $w->where('i.title', 'like', "%{$s}%")->orWhere('c.name', 'like', "%{$s}%")->orWhere('i.location', 'like', "%{$s}%")))
            ->orderByDesc('i.inspection_date')->orderByDesc('i.id');
        $p = $q->paginate((int) $request->query('per_page', 20), ['i.*', 'p.name as project', 'c.name as checklist', 'u.name as inspector']);
        $ncrs = DB::table('ncrs')->whereNull('deleted_at')->whereIn('inspection_id', collect($p->items())->pluck('id'))->groupBy('inspection_id')->selectRaw('inspection_id, COUNT(*) c')->pluck('c', 'inspection_id');

        return response()->json(['data' => collect($p->items())->map(fn ($i) => (array) $i + ['ncr_count' => (int) ($ncrs[$i->id] ?? 0), 'overdue' => $i->status !== 'completed' && substr((string) $i->inspection_date, 0, 10) < now()->toDateString()]),
            'meta' => ['current_page' => $p->currentPage(), 'last_page' => $p->lastPage(), 'per_page' => $p->perPage(), 'total' => $p->total()]]);
    }

    public function show(int $id): JsonResponse
    {
        $i = DB::table('inspections as i')->whereNull('i.deleted_at')->leftJoin('projects as p', 'p.id', '=', 'i.project_id')->leftJoin('checklists as c', 'c.id', '=', 'i.checklist_id')->leftJoin('users as u', 'u.id', '=', 'i.inspector_id')
            ->where('i.id', $id)->first(['i.*', 'p.name as project', 'c.name as checklist', 'u.name as inspector']) ?? abort(404);

        return response()->json(['data' => (array) $i + [
            'items' => DB::table('checklist_items')->whereNull('deleted_at')->where('inspection_id', $id)->orderBy('sequence')->orderBy('id')->get(['id', 'item_text', 'result', 'remarks', 'is_mandatory', 'is_critical', 'sequence']),
            'ncrs' => DB::table('ncrs')->whereNull('deleted_at')->where('inspection_id', $id)->get(['id', 'ncr_no', 'title', 'severity', 'status']),
            'activity' => $this->activity('inspection', $id),
        ]]);
    }

    /** Schedule an inspection; if a template is chosen its items are copied in so the inspector can just tick through them. */
    public function store(Request $request): JsonResponse
    {
        $d = $request->validate([
            'project_id' => 'required|exists:projects,id', 'type' => 'required|in:material,work,site_audit', 'title' => 'nullable|string|max:200', 'checklist_id' => 'nullable|exists:checklists,id',
            'inspection_date' => 'required|date', 'inspector_id' => 'nullable|exists:users,id', 'location' => 'nullable|string|max:200',
        ]);
        $id = DB::transaction(function () use ($d, $request) {
            $tpl = ! empty($d['checklist_id']) ? DB::table('checklists')->find($d['checklist_id']) : null;
            $id = DB::table('inspections')->insertGetId([
                'project_id' => $d['project_id'], 'type' => $d['type'], 'title' => $d['title'] ?? $tpl->name ?? null, 'checklist_id' => $d['checklist_id'] ?? null, 'inspection_date' => $d['inspection_date'],
                'inspector_id' => $d['inspector_id'] ?? $request->user()->id, 'location' => $d['location'] ?? null, 'status' => 'scheduled', 'created_at' => now(), 'updated_at' => now(),
            ]);
            if ($tpl) {
                foreach (DB::table('checklist_template_items')->whereNull('deleted_at')->where('checklist_id', $tpl->id)->orderBy('sequence')->get() as $it) {
                    DB::table('checklist_items')->insert(['checklist_id' => $tpl->id, 'inspection_id' => $id, 'item_text' => $it->text, 'result' => 'na', 'is_mandatory' => $it->is_mandatory, 'is_critical' => $it->is_critical, 'sequence' => $it->sequence, 'created_at' => now(), 'updated_at' => now()]);
                }
            }
            Qms::log('inspection', $id, $request->user()->id, 'scheduled');

            return $id;
        });
        if (! empty($d['inspector_id'])) {
            Qms::notify((int) $d['inspector_id'], 'Inspection assigned: '.($d['title'] ?? 'Quality inspection'), 'Due '.$d['inspection_date'], null, 'normal', $request->user()->id);
        }

        return response()->json(['data' => ['id' => $id]], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $row = DB::table('inspections')->whereNull('deleted_at')->find($id) ?? abort(404);
        abort_if($row->status === 'completed', 422, 'A completed inspection cannot be edited.');
        $d = $request->validate(['inspection_date' => 'sometimes|date', 'inspector_id' => 'nullable|exists:users,id', 'location' => 'nullable|string|max:200', 'title' => 'nullable|string|max:200']);
        DB::table('inspections')->where('id', $id)->update($d + ['updated_at' => now()]);
        Qms::log('inspection', $id, $request->user()->id, 'updated');

        return response()->json(['data' => ['id' => $id]]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $row = DB::table('inspections')->whereNull('deleted_at')->find($id) ?? abort(404);
        abort_if($row->status === 'completed', 422, 'Completed inspections are part of the quality record and cannot be deleted.');
        DB::table('inspections')->where('id', $id)->update(['deleted_at' => now()]);

        return response()->json(['message' => 'Inspection deleted.']);
    }

    /**
     * Record results. Scores the inspection, decides pass / conditional / fail, and raises one NCR when anything failed
     * (severity: critical if a critical item failed, major if a mandatory item failed, else minor).
     */
    public function complete(Request $request, int $id): JsonResponse
    {
        $row = DB::table('inspections')->whereNull('deleted_at')->find($id) ?? abort(404);
        abort_if($row->status === 'completed', 422, 'This inspection is already completed.');
        $d = $request->validate([
            'items' => 'required|array|min:1|max:200', 'items.*.id' => 'nullable|integer', 'items.*.item_text' => 'required_without:items.*.id|nullable|string|max:500',
            'items.*.result' => 'required|in:pass,fail,na', 'items.*.remarks' => 'nullable|string|max:500', 'items.*.is_mandatory' => 'sometimes|boolean', 'items.*.is_critical' => 'sometimes|boolean',
            'remarks' => 'nullable|string|max:1000',
        ]);
        foreach ($d['items'] as $i => $it) {
            if ($it['result'] === 'fail' && trim((string) ($it['remarks'] ?? '')) === '') {
                throw ValidationException::withMessages(["items.$i.remarks" => 'Add a remark for every failed item.']);
            }
        }

        $out = DB::transaction(function () use ($row, $id, $d, $request) {
            $existing = DB::table('checklist_items')->where('inspection_id', $id)->get()->keyBy('id');
            $eval = [];
            foreach ($d['items'] as $n => $it) {
                $base = $it['id'] ?? null ? $existing[$it['id']] ?? null : null;
                $mand = $base ? (bool) $base->is_mandatory : ! empty($it['is_mandatory']);
                $crit = $base ? (bool) $base->is_critical : ! empty($it['is_critical']);
                if ($base) {
                    DB::table('checklist_items')->where('id', $base->id)->update(['result' => $it['result'], 'remarks' => $it['remarks'] ?? null, 'updated_at' => now()]);
                } else {
                    DB::table('checklist_items')->insert(['inspection_id' => $id, 'item_text' => $it['item_text'], 'result' => $it['result'], 'remarks' => $it['remarks'] ?? null, 'is_mandatory' => $mand || $crit, 'is_critical' => $crit, 'sequence' => $n + 1, 'created_at' => now(), 'updated_at' => now()]);
                }
                $eval[] = ['result' => $it['result'], 'is_mandatory' => $mand || $crit, 'is_critical' => $crit, 'text' => $base->item_text ?? $it['item_text'], 'remarks' => $it['remarks'] ?? null];
            }
            $ev = Qms::evaluate($eval);
            DB::table('inspections')->where('id', $id)->update(['status' => 'completed', 'score' => $ev['score'], 'result' => $ev['result'], 'completed_at' => now(), 'remarks' => $d['remarks'] ?? null, 'updated_at' => now()]);
            Qms::log('inspection', $id, $request->user()->id, 'completed', ucfirst($ev['result']).($ev['score'] !== null ? " · {$ev['score']}%" : ''));

            $ncrId = null;
            if ($ev['failed'] > 0) {
                $failed = array_values(array_filter($eval, fn ($e) => $e['result'] === 'fail'));
                $sev = $ev['critical_failed'] ? 'critical' : ($ev['mandatory_failed'] ? 'major' : 'minor');
                $ncrId = DB::table('ncrs')->insertGetId([
                    'ncr_no' => Qms::nextNcrNo(), 'project_id' => $row->project_id, 'inspection_id' => $id, 'title' => mb_substr(($row->title ?: 'Inspection')." — {$ev['failed']} failed item(s)", 0, 200),
                    'description' => "Failed items:\n".collect($failed)->map(fn ($f) => '• '.$f['text'].($f['remarks'] ? ' — '.$f['remarks'] : ''))->implode("\n"),
                    'category' => $row->type === 'material' ? 'material' : 'workmanship', 'severity' => $sev, 'status' => 'open', 'location' => $row->location, 'raised_by' => $request->user()->id,
                    'due_date' => now()->addDays($sev === 'critical' ? 3 : ($sev === 'major' ? 7 : 14))->toDateString(), 'created_at' => now(), 'updated_at' => now(),
                ]);
                Qms::log('ncr', $ncrId, $request->user()->id, 'raised', 'Auto-raised from inspection #'.$id);
            }

            return ['ev' => $ev, 'ncr_id' => $ncrId];
        });

        return response()->json(['data' => ['score' => $out['ev']['score'], 'result' => $out['ev']['result'], 'failed' => $out['ev']['failed'], 'ncr_id' => $out['ncr_id']]]);
    }

    private function activity(string $type, int $id)
    {
        return DB::table('quality_activity as a')->leftJoin('users as u', 'u.id', '=', 'a.user_id')->where('a.entity_type', $type)->where('a.entity_id', $id)->orderBy('a.id')->get(['a.action', 'a.remarks', 'a.created_at as at', 'u.name as user']);
    }
}
