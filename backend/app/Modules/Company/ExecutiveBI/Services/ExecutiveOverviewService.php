<?php

declare(strict_types=1);

namespace App\Modules\Company\ExecutiveBI\Services;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * One company-wide payload behind the Executive BI dashboard (CEO / CFO /
 * Operations / Sales & Procurement / Risk tabs). Everything is read straight
 * from the tables with plain aggregates; `project_id` narrows the
 * project-scoped sections, `months` sets the trend window.
 */
final class ExecutiveOverviewService
{
    /** @var array<string,bool> */
    private array $softDeletes = [];

    public function build(?int $projectId, int $months): array
    {
        $months = max(3, min(24, $months));
        $start = Carbon::now()->startOfMonth()->subMonths($months - 1);

        return [
            'generated_at' => now()->toIso8601String(),
            'filters' => ['project_id' => $projectId, 'months' => $months],
            'kpis' => $this->kpis($projectId),
            'trend' => $this->trend($projectId, $start, $months),
            'projects_by_status' => $this->t('projects')->selectRaw('status, COUNT(*) c')->groupBy('status')->pluck('c', 'status'),
            'projects' => $this->projectTable($projectId),
            'expense_by_category' => $this->scoped($this->t('expenses')->where('status', 'approved'), $projectId)
                ->selectRaw('category, SUM(amount) total')->groupBy('category')->orderByDesc('total')->get(),
            'receivables_aging' => $this->aging($projectId),
            'top_receivables' => $this->topReceivables($projectId),
            'pipeline' => $this->pipeline(),
            'procurement' => $this->procurement($start, $months),
            'operations' => $this->operations($projectId),
            'risk' => $this->risk($projectId),
        ];
    }

    /* ----------------------------------------------------------------- KPIs */

    private function kpis(?int $pid): array
    {
        $invoiced = (float) $this->scoped($this->t('invoices')->where('status', '!=', 'draft'), $pid)->sum('amount');
        $collected = (float) $this->paymentsQuery($pid)->sum('p.amount');
        $expenses = (float) $this->scoped($this->t('expenses')->where('status', 'approved'), $pid)->sum('amount');
        $budget = (float) $this->scoped($this->t('budgets'), $pid)->sum('total_budget');

        $open = $this->scoped($this->t('invoices')->whereIn('status', ['sent', 'partially_paid', 'overdue']), $pid);
        $receivable = (float) (clone $open)->sum('amount') - (float) $this->paymentsQuery($pid, ['sent', 'partially_paid', 'overdue'])->sum('p.amount');
        $overdue = collect($this->openInvoices($pid))
            ->filter(fn ($i) => $i['status'] === 'overdue' || ($i['due_date'] && Carbon::parse($i['due_date'])->isPast()));

        $activeProjects = $this->t('projects')->where('status', 'active')->count();

        return [
            'invoiced' => $invoiced,
            'collected' => $collected,
            'expenses' => $expenses,
            'net_cash' => round($collected - $expenses, 2),
            'gross_margin_pct' => $invoiced > 0 ? round(($invoiced - $expenses) / $invoiced * 100, 1) : null,
            'collection_rate_pct' => $invoiced > 0 ? round($collected / $invoiced * 100, 1) : null,
            'receivables' => round($receivable, 2),
            'overdue_invoices' => $overdue->count(),
            'overdue_amount' => round((float) $overdue->sum('balance'), 2),
            'budget' => $budget,
            'budget_utilisation_pct' => $budget > 0 ? round($expenses / $budget * 100, 1) : null,
            'open_po_value' => (float) $this->t('purchase_orders')->whereIn('status', ['sent', 'acknowledged', 'partially_received'])->sum('total_amount'),
            'open_po_count' => $this->t('purchase_orders')->whereIn('status', ['sent', 'acknowledged', 'partially_received'])->count(),
            'active_projects' => $activeProjects,
            'total_projects' => $this->t('projects')->count(),
            'clients' => $this->t('clients')->count(),
            'vendors' => $this->t('vendors')->count(),
            'labour_headcount' => $this->t('labourers')->where('status', 'active')->count(),
            'equipment_assets' => $this->t('equipment_assets')->count(),
            'pending_expense_approvals' => $this->t('expenses')->where('status', 'pending')->count(),
        ];
    }

    /* ---------------------------------------------------------------- Trend */

    private function trend(?int $pid, Carbon $start, int $months): array
    {
        $fmt = "DATE_FORMAT(%s, '%%Y-%%m')";
        $inv = $this->scoped($this->t('invoices')->where('status', '!=', 'draft')->whereDate('invoice_date', '>=', $start), $pid)
            ->selectRaw(sprintf($fmt, 'invoice_date').' m, SUM(amount) v')->groupBy('m')->pluck('v', 'm');
        $col = $this->paymentsQuery($pid)->whereDate('p.received_date', '>=', $start)
            ->selectRaw(sprintf($fmt, 'p.received_date').' m, SUM(p.amount) v')->groupBy('m')->pluck('v', 'm');
        $exp = $this->scoped($this->t('expenses')->where('status', 'approved')->whereDate('expense_date', '>=', $start), $pid)
            ->selectRaw(sprintf($fmt, 'expense_date').' m, SUM(amount) v')->groupBy('m')->pluck('v', 'm');

        $out = [];
        for ($i = 0; $i < $months; $i++) {
            $key = $start->copy()->addMonths($i)->format('Y-m');
            $out[] = [
                'month' => $key,
                'invoiced' => (float) ($inv[$key] ?? 0),
                'collected' => (float) ($col[$key] ?? 0),
                'expenses' => (float) ($exp[$key] ?? 0),
                'net' => round((float) ($col[$key] ?? 0) - (float) ($exp[$key] ?? 0), 2),
            ];
        }

        return $out;
    }

    /* ------------------------------------------------------- Project table */

    private function projectTable(?int $pid): array
    {
        $projects = $this->t('projects')->when($pid, fn ($q) => $q->where('id', $pid))->orderByDesc('id')->limit(50)
            ->get(['id', 'project_code', 'name', 'status', 'start_date', 'end_date']);
        $ids = $projects->pluck('id');

        $budget = $this->t('budgets')->whereIn('project_id', $ids)->groupBy('project_id')->selectRaw('project_id, SUM(total_budget) v')->pluck('v', 'project_id');
        $spent = $this->t('expenses')->where('status', 'approved')->whereIn('project_id', $ids)->groupBy('project_id')->selectRaw('project_id, SUM(amount) v')->pluck('v', 'project_id');
        $invoiced = $this->t('invoices')->where('status', '!=', 'draft')->whereIn('project_id', $ids)->groupBy('project_id')->selectRaw('project_id, SUM(amount) v')->pluck('v', 'project_id');
        $collected = DB::table('payments_received as p')->join('invoices as i', 'i.id', '=', 'p.invoice_id')
            ->whereNull('p.deleted_at')->whereIn('i.project_id', $ids)->groupBy('i.project_id')->selectRaw('i.project_id, SUM(p.amount) v')->pluck('v', 'project_id');
        $delay = DB::table('delays')->whereIn('project_id', $ids)->groupBy('project_id')->selectRaw('project_id, SUM(delay_days) v')->pluck('v', 'project_id');
        $issues = $this->t('issues')->whereIn('status', ['open', 'in_progress'])->whereIn('project_id', $ids)->groupBy('project_id')->selectRaw('project_id, COUNT(*) v')->pluck('v', 'project_id');
        $progress = DB::table('progress_updates as pu')
            ->joinSub(DB::table('progress_updates')->selectRaw('MAX(id) mid')->groupBy('activity_id'), 'm', 'm.mid', '=', 'pu.id')
            ->whereIn('pu.project_id', $ids)->groupBy('pu.project_id')->selectRaw('pu.project_id, AVG(pu.percent_complete) v')->pluck('v', 'project_id');

        return $projects->map(function ($p) use ($budget, $spent, $invoiced, $collected, $delay, $issues, $progress) {
            $b = (float) ($budget[$p->id] ?? 0);
            $s = (float) ($spent[$p->id] ?? 0);
            $d = (int) ($delay[$p->id] ?? 0);
            $health = 'good';
            if (($b > 0 && $s > $b) || $d > 14) {
                $health = 'critical';
            } elseif (($b > 0 && $s > $b * 0.9) || $d > 0) {
                $health = 'warning';
            }

            return [
                'id' => $p->id, 'code' => $p->project_code, 'name' => $p->name, 'status' => $p->status,
                'end_date' => $p->end_date,
                'budget' => $b, 'spent' => $s,
                'invoiced' => (float) ($invoiced[$p->id] ?? 0), 'collected' => (float) ($collected[$p->id] ?? 0),
                'progress_pct' => isset($progress[$p->id]) ? round((float) $progress[$p->id], 1) : null,
                'delay_days' => $d, 'open_issues' => (int) ($issues[$p->id] ?? 0), 'health' => $health,
            ];
        })->all();
    }

    /* ---------------------------------------------------------- Receivables */

    private function aging(?int $pid): array
    {
        $rows = $this->openInvoices($pid);
        $buckets = ['current' => 0.0, 'd1_30' => 0.0, 'd31_60' => 0.0, 'd61_90' => 0.0, 'd90_plus' => 0.0];
        foreach ($rows as $r) {
            $late = $r['due_date'] ? Carbon::parse($r['due_date'])->diffInDays(now(), false) : 0;
            $k = $late <= 0 ? 'current' : ($late <= 30 ? 'd1_30' : ($late <= 60 ? 'd31_60' : ($late <= 90 ? 'd61_90' : 'd90_plus')));
            $buckets[$k] += $r['balance'];
        }

        return array_map(fn ($v) => round($v, 2), $buckets);
    }

    private function topReceivables(?int $pid): array
    {
        return collect($this->openInvoices($pid))->sortByDesc('balance')->take(8)->values()->all();
    }

    /** Unpaid balance per open invoice. */
    private function openInvoices(?int $pid): array
    {
        $paid = DB::table('payments_received')->whereNull('deleted_at')->groupBy('invoice_id')->selectRaw('invoice_id, SUM(amount) v')->pluck('v', 'invoice_id');
        $clients = $this->t('clients')->pluck('name', 'id');

        return $this->scoped($this->t('invoices')->whereIn('status', ['sent', 'partially_paid', 'overdue']), $pid)
            ->get(['id', 'invoice_number', 'client_id', 'project_id', 'amount', 'due_date', 'status'])
            ->map(fn ($i) => [
                'id' => $i->id, 'invoice_number' => $i->invoice_number, 'client' => $clients[$i->client_id] ?? '—',
                'due_date' => $i->due_date, 'status' => $i->status,
                'amount' => (float) $i->amount, 'balance' => round((float) $i->amount - (float) ($paid[$i->id] ?? 0), 2),
            ])->filter(fn ($i) => $i['balance'] > 0)->values()->all();
    }

    /* ------------------------------------------------------ Sales pipeline */

    private function pipeline(): array
    {
        $leads = $this->t('leads')->selectRaw('status, COUNT(*) c, SUM(estimated_value) v')->groupBy('status')->get()->keyBy('status');
        $opps = $this->t('opportunities')->selectRaw('stage, COUNT(*) c, SUM(estimated_value) v')->groupBy('stage')->get();
        $won = (int) ($leads['won']->c ?? 0);
        $lost = (int) ($leads['lost']->c ?? 0);

        return [
            'leads_by_status' => collect(['new', 'contacted', 'qualified', 'proposal_sent', 'won', 'lost'])
                ->map(fn ($s) => ['status' => $s, 'count' => (int) ($leads[$s]->c ?? 0), 'value' => (float) ($leads[$s]->v ?? 0)])->all(),
            'opportunities_by_stage' => $opps->map(fn ($o) => ['stage' => $o->stage ?: 'unstaged', 'count' => (int) $o->c, 'value' => (float) $o->v])->all(),
            'open_pipeline_value' => (float) $this->t('opportunities')->where('status', 'open')->sum('estimated_value'),
            'win_rate_pct' => ($won + $lost) > 0 ? round($won / ($won + $lost) * 100, 1) : null,
            'lost_reasons' => $this->t('leads')->where('status', 'lost')->whereNotNull('lost_reason')
                ->selectRaw('lost_reason reason, COUNT(*) c')->groupBy('reason')->orderByDesc('c')->limit(6)->get(),
        ];
    }

    /* ---------------------------------------------------------- Procurement */

    private function procurement(Carbon $start, int $months): array
    {
        $monthly = $this->t('purchase_orders')->whereNotIn('status', ['draft', 'cancelled'])->whereDate('created_at', '>=', $start)
            ->selectRaw("DATE_FORMAT(created_at, '%Y-%m') m, SUM(total_amount) v, COUNT(*) c")->groupBy('m')->get()->keyBy('m');
        $series = [];
        for ($i = 0; $i < $months; $i++) {
            $k = $start->copy()->addMonths($i)->format('Y-m');
            $series[] = ['month' => $k, 'spend' => (float) ($monthly[$k]->v ?? 0), 'orders' => (int) ($monthly[$k]->c ?? 0)];
        }

        return [
            'monthly_spend' => $series,
            'by_status' => $this->t('purchase_orders')->selectRaw('status, COUNT(*) c, SUM(total_amount) v')->groupBy('status')->get(),
            'top_vendors' => $this->t('purchase_orders as po')->join('vendors as v', 'v.id', '=', 'po.vendor_id')
                ->whereNotIn('po.status', ['draft', 'cancelled'])->groupBy('v.id', 'v.name')->orderByDesc('spend')->limit(6)
                ->get(['v.name', DB::raw('SUM(po.total_amount) spend'), DB::raw('COUNT(po.id) orders')]),
            'pending_material_requests' => $this->t('material_requests')->where('status', 'pending')->count(),
        ];
    }

    /* ----------------------------------------------------------- Operations */

    private function operations(?int $pid): array
    {
        $names = $this->t('projects')->pluck('name', 'id');

        return [
            'delay_days_total' => (int) $this->scopedPlain(DB::table('delays'), $pid)->sum('delay_days'),
            'delays_by_project' => $this->scopedPlain(DB::table('delays'), $pid)->selectRaw('project_id, SUM(delay_days) days')
                ->groupBy('project_id')->orderByDesc('days')->limit(6)->get()
                ->map(fn ($r) => ['project' => $names[$r->project_id] ?? "#{$r->project_id}", 'days' => (int) $r->days])->all(),
            'delay_reasons' => $this->scopedPlain(DB::table('delays'), $pid)->selectRaw('reason, SUM(delay_days) days')
                ->groupBy('reason')->orderByDesc('days')->limit(6)->get(),
            'tasks_by_status' => $this->scoped($this->t('tasks'), $pid)->selectRaw('status, COUNT(*) c')->groupBy('status')->pluck('c', 'status'),
            'overdue_tasks' => $this->scoped($this->t('tasks')->whereIn('status', ['open', 'in_progress'])->whereDate('due_date', '<', now()), $pid)->count(),
            'milestones' => $this->scopedPlain(DB::table('milestones'), $pid)->whereIn('status', ['pending', 'delayed'])->orderBy('target_date')->limit(8)
                ->get(['id', 'project_id', 'name', 'target_date', 'status'])
                ->map(fn ($m) => [
                    'id' => $m->id, 'project' => $names[$m->project_id] ?? '—', 'name' => $m->name,
                    'target_date' => $m->target_date, 'status' => $m->status,
                    'overdue' => $m->target_date && Carbon::parse($m->target_date)->isPast(),
                ])->all(),
            'milestones_by_status' => $this->scopedPlain(DB::table('milestones'), $pid)->selectRaw('status, COUNT(*) c')->groupBy('status')->pluck('c', 'status'),
            'issues_by_severity' => $this->scoped($this->t('issues')->whereIn('status', ['open', 'in_progress']), $pid)->selectRaw('severity, COUNT(*) c')->groupBy('severity')->pluck('c', 'severity'),
            'attendance_14d' => $this->attendance($pid),
            'equipment_by_status' => $this->t('equipment_assets')->selectRaw('status, COUNT(*) c')->groupBy('status')->pluck('c', 'status'),
        ];
    }

    private function attendance(?int $pid): array
    {
        $rows = $this->scoped($this->t('attendance')->whereDate('date', '>=', now()->subDays(13)), $pid)
            ->selectRaw("date d, COUNT(DISTINCT CASE WHEN status='present' THEN labourer_id END) present, COUNT(DISTINCT CASE WHEN status='half_day' THEN labourer_id END) half_day, COUNT(DISTINCT CASE WHEN status='absent' THEN labourer_id END) absent")->groupBy('d')->get()->keyBy('d');
        $out = [];
        for ($i = 13; $i >= 0; $i--) {
            $d = now()->subDays($i)->toDateString();
            $out[] = ['date' => $d, 'present' => (int) ($rows[$d]->present ?? 0), 'half_day' => (int) ($rows[$d]->half_day ?? 0), 'absent' => (int) ($rows[$d]->absent ?? 0)];
        }

        return $out;
    }

    /* ----------------------------------------------------------------- Risk */

    private function risk(?int $pid): array
    {
        $names = $this->t('projects')->pluck('name', 'id');

        return [
            'alerts_by_severity' => $this->scoped($this->t('ai_alerts')->where('resolved', false), $pid)->selectRaw('severity, COUNT(*) c')->groupBy('severity')->pluck('c', 'severity'),
            'alerts' => $this->scoped($this->t('ai_alerts')->where('resolved', false), $pid)->orderByDesc('generated_at')->limit(10)
                ->get(['id', 'project_id', 'alert_type', 'severity', 'message', 'generated_at'])
                ->map(fn ($a) => (array) $a + ['project' => $names[$a->project_id] ?? null])->all(),
            'incidents_by_severity' => $this->scoped($this->t('safety_incidents'), $pid)->selectRaw('severity, COUNT(*) c')->groupBy('severity')->pluck('c', 'severity'),
            'open_incidents' => $this->scoped($this->t('safety_incidents')->whereNull('closed_at'), $pid)->count(),
            'lost_time_incidents' => $this->scoped($this->t('safety_incidents')->where('lost_time', true), $pid)->count(),
            'incidents_30d' => $this->scoped($this->t('safety_incidents')->where('occurred_at', '>=', now()->subDays(30)), $pid)->count(),
            'ncr_by_status' => $this->scoped($this->t('ncrs'), $pid)->selectRaw('status, COUNT(*) c')->groupBy('status')->pluck('c', 'status'),
            'recent_incidents' => $this->scoped($this->t('safety_incidents'), $pid)->orderByDesc('occurred_at')->limit(6)
                ->get(['id', 'incident_no', 'project_id', 'type', 'severity', 'occurred_at', 'status'])
                ->map(fn ($i) => (array) $i + ['project' => $names[$i->project_id] ?? null])->all(),
        ];
    }

    /* -------------------------------------------------------------- helpers */

    /** Table query that skips soft-deleted rows when the table has deleted_at. */
    private function t(string $table): Builder
    {
        $name = trim(explode(' as ', $table)[0]);
        $this->softDeletes[$name] ??= Schema::hasColumn($name, 'deleted_at');
        $alias = str_contains($table, ' as ') ? trim(explode(' as ', $table)[1]) : $name;

        $q = DB::table($table);

        return $this->softDeletes[$name] ? $q->whereNull("{$alias}.deleted_at") : $q;
    }

    private function scoped(Builder $q, ?int $pid): Builder
    {
        return $pid ? $q->where('project_id', $pid) : $q;
    }

    private function scopedPlain(Builder $q, ?int $pid): Builder
    {
        return $this->scoped($q, $pid);
    }

    /** Payments joined to their (non-draft) invoices. */
    private function paymentsQuery(?int $pid, ?array $invoiceStatuses = null): Builder
    {
        return DB::table('payments_received as p')->join('invoices as i', 'i.id', '=', 'p.invoice_id')
            ->whereNull('p.deleted_at')->whereNull('i.deleted_at')
            ->when($invoiceStatuses, fn ($q) => $q->whereIn('i.status', $invoiceStatuses))
            ->when($pid, fn ($q) => $q->where('i.project_id', $pid));
    }
}
