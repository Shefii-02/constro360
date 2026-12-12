<?php

declare(strict_types=1);

namespace App\Modules\Company\ProjectExecution\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Company\ProjectExecution\Models\Project;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** Everything that happens on a project, day by day: one query set for a date window. */
final class CalendarController extends Controller
{
    public function show(Request $request, Project $project): JsonResponse
    {
        $d = $request->validate([
            'from' => ['required', 'date'],
            'to' => ['required', 'date', 'after_or_equal:from'],
        ]);
        $from = CarbonImmutable::parse($d['from'])->startOfDay();
        $to = CarbonImmutable::parse($d['to'])->startOfDay();
        abort_if($from->diffInDays($to) > 70, 422, 'Choose a window of at most 70 days.');

        $today = now()->toDateString();
        $days = [];
        for ($c = $from; $c->lte($to); $c = $c->addDay()) {
            $days[$c->toDateString()] = ['events' => [], 'dpr' => null, 'attendance' => null, 'stock' => null];
        }
        $add = function (?string $date, array $event) use (&$days) {
            $date = $date ? substr($date, 0, 10) : null;
            if ($date && isset($days[$date])) {
                $days[$date]['events'][] = $event;
            }
        };
        // Not every table soft-deletes; only filter where the column exists.
        $live = fn (string $table) => DB::table($table)->where('project_id', $project->id)
            ->when(Schema::hasColumn($table, 'deleted_at'), fn ($q) => $q->whereNull('deleted_at'));
        $f = $from->toDateString();
        $t = $to->toDateString();
        $pid = $project->id;

        // Tasks due
        $live('tasks')->whereBetween('due_date', [$f, $t])->get(['id', 'title', 'status', 'due_date'])
            ->each(fn ($r) => $add($r->due_date, ['type' => 'task', 'id' => $r->id, 'title' => $r->title, 'status' => $r->status, 'overdue' => $r->status !== 'completed' && $r->status !== 'cancelled' && $r->due_date < $today]));

        // Activities: start / end markers plus "running" on every day in between
        DB::table('activities as a')->join('wbs_items as w', 'w.id', '=', 'a.wbs_item_id')->where('w.project_id', $pid)
            ->where(fn ($q) => $q->whereBetween('a.planned_start', [$f, $t])->orWhereBetween('a.planned_end', [$f, $t])
                ->orWhere(fn ($z) => $z->where('a.planned_start', '<', $f)->where('a.planned_end', '>', $t)))
            ->get(['a.id', 'a.name', 'a.status', 'a.planned_start', 'a.planned_end', 'w.name as package'])
            ->each(function ($r) use (&$days, $add, $f, $t) {
                $start = $r->planned_start ? substr($r->planned_start, 0, 10) : null;
                $end = $r->planned_end ? substr($r->planned_end, 0, 10) : null;
                $base = ['type' => 'activity', 'id' => $r->id, 'title' => $r->name, 'status' => $r->status, 'note' => $r->package];
                if ($start && $end) {
                    foreach (array_keys($days) as $day) {
                        if ($day >= $start && $day <= $end) {
                            $kind = $day === $start && $day === $end ? 'start_end' : ($day === $start ? 'starts' : ($day === $end ? 'ends' : 'running'));
                            $days[$day]['events'][] = $base + ['kind' => $kind];
                        }
                    }
                } else {
                    $add($start ?? $end, $base + ['kind' => $start ? 'starts' : 'ends']);
                }
            });

        // Milestones
        $live('milestones')->whereBetween('target_date', [$f, $t])->get(['id', 'name', 'status', 'target_date', 'actual_date'])
            ->each(fn ($r) => $add($r->target_date, ['type' => 'milestone', 'id' => $r->id, 'title' => $r->name, 'status' => $r->status, 'overdue' => $r->status === 'pending' && $r->target_date < $today]));

        // Snags due
        $live('snags')->whereBetween('due_date', [$f, $t])->get(['id', 'seq', 'title', 'status', 'priority', 'due_date'])
            ->each(fn ($r) => $add($r->due_date, ['type' => 'snag', 'id' => $r->id, 'title' => $r->title, 'status' => $r->status, 'note' => sprintf('SNAG-%04d · %s', $r->seq, $r->priority), 'overdue' => $r->status !== 'closed' && $r->due_date < $today]));

        // Quality: inspections and NCR due dates
        $live('inspections')->whereBetween('inspection_date', [$f, $t])->get(['id', 'title', 'status', 'inspection_date'])
            ->each(fn ($r) => $add($r->inspection_date, ['type' => 'inspection', 'id' => $r->id, 'title' => $r->title ?: 'Inspection', 'status' => $r->status]));
        $live('ncrs')->whereBetween('due_date', [$f, $t])->get(['id', 'title', 'status', 'due_date'])
            ->each(fn ($r) => $add($r->due_date, ['type' => 'ncr', 'id' => $r->id, 'title' => $r->title ?: 'NCR', 'status' => $r->status, 'overdue' => ! in_array($r->status, ['closed', 'resolved'], true) && $r->due_date < $today]));

        // Daily reports
        DB::table('daily_progress_reports as r')->where('r.project_id', $pid)->whereNull('r.deleted_at')->whereBetween('r.report_date', [$f, $t])
            ->selectRaw('r.id, r.report_date, r.weather, r.temperature_c, r.labour_count, '
                .'(select count(*) from dpr_materials m where m.dpr_id = r.id) materials_count, '
                .'(select count(*) from dpr_hindrances h where h.dpr_id = r.id) hindrances_count, '
                .'(select coalesce(sum(h.hours_lost),0) from dpr_hindrances h where h.dpr_id = r.id) hours_lost, '
                ."(select count(*) from site_media s where s.related_type = 'dpr' and s.related_id = r.id and s.deleted_at is null) media_count")
            ->get()->each(function ($r) use (&$days) {
                $day = substr($r->report_date, 0, 10);
                if (isset($days[$day])) {
                    $days[$day]['dpr'] = [
                        'id' => $r->id, 'weather' => $r->weather, 'temperature_c' => $r->temperature_c !== null ? (float) $r->temperature_c : null,
                        'labour_count' => (int) $r->labour_count, 'materials_count' => (int) $r->materials_count,
                        'hindrances_count' => (int) $r->hindrances_count, 'hours_lost' => (float) $r->hours_lost, 'media_count' => (int) $r->media_count,
                    ];
                }
            });

        // Labour attendance (distinct labourers per day)
        $live('attendance')->whereBetween('date', [$f, $t])
            ->selectRaw("date, count(distinct case when status = 'present' then labourer_id end) present, count(distinct case when status = 'half_day' then labourer_id end) half_day, count(distinct case when status = 'absent' then labourer_id end) absent")
            ->groupBy('date')->get()->each(function ($r) use (&$days) {
                $day = substr($r->date, 0, 10);
                if (isset($days[$day])) {
                    $days[$day]['attendance'] = ['present' => (int) $r->present, 'half_day' => (int) $r->half_day, 'absent' => (int) $r->absent];
                }
            });

        // Stock movement on site
        $live('stock_transactions')->whereIn('type', ['receipt', 'consumption'])
            ->whereBetween(DB::raw('DATE(transacted_at)'), [$f, $t])
            ->selectRaw("DATE(transacted_at) d, sum(type = 'receipt') receipts, sum(type = 'consumption') consumption")->groupBy('d')->get()
            ->each(function ($r) use (&$days) {
                if (isset($days[$r->d])) {
                    $days[$r->d]['stock'] = ['receipts' => (int) $r->receipts, 'consumption' => (int) $r->consumption];
                }
            });

        return response()->json(['data' => ['from' => $f, 'to' => $t, 'today' => $today, 'days' => $days]]);
    }
}
