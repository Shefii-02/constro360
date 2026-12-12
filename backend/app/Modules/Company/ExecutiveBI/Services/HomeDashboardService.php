<?php

declare(strict_types=1);

namespace App\Modules\Company\ExecutiveBI\Services;

use App\Models\User;
use App\Modules\Company\Shared\Services\FeatureAccessService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Personal landing-page payload. Every section is returned only when its
 * module is enabled, so a company that has switched a module off never
 * sees (or pays the query cost for) its numbers.
 */
final class HomeDashboardService
{
    public function __construct(private readonly FeatureAccessService $access) {}

    public function build(User $user): array
    {
        $on = fn (string $m) => $this->access->isModuleEnabled($m);
        $live = fn (string $t) => Schema::hasColumn($t, 'deleted_at') ? DB::table($t)->whereNull('deleted_at') : DB::table($t);
        $names = DB::table('projects')->pluck('name', 'id');
        $out = ['user' => ['id' => $user->id, 'name' => $user->name], 'sections' => []];

        $out['unread_notifications'] = Schema::hasTable('user_notifications')
            ? DB::table('user_notifications')->where('user_id', $user->id)->whereNull('read_at')->count() : 0;

        if ($on('PROJECT_EXECUTION')) {
            $out['sections']['projects'] = [
                'active' => $live('projects')->where('status', 'active')->count(),
                'planning' => $live('projects')->where('status', 'planning')->count(),
                'by_status' => $live('projects')->selectRaw('status, COUNT(*) c')->groupBy('status')->pluck('c', 'status'),
                'open_issues' => $live('issues')->whereIn('status', ['open', 'in_progress'])->count(),
                'my_tasks' => $live('tasks')->where('assigned_to', $user->id)->whereIn('status', ['open', 'in_progress'])
                    ->orderByRaw('due_date IS NULL, due_date')->limit(6)->get(['id', 'project_id', 'title', 'due_date', 'status'])
                    ->map(fn ($t) => (array) $t + ['project' => $names[$t->project_id] ?? null, 'overdue' => $t->due_date && $t->due_date < now()->toDateString()])->all(),
                'milestones' => DB::table('milestones')->whereIn('status', ['pending', 'delayed'])->orderBy('target_date')->limit(6)
                    ->get(['id', 'project_id', 'name', 'target_date', 'status'])
                    ->map(fn ($m) => (array) $m + ['project' => $names[$m->project_id] ?? null, 'overdue' => $m->target_date && $m->target_date < now()->toDateString()])->all(),
                'recent_dpr' => DB::table('daily_progress_reports')->whereNull('deleted_at')->orderByDesc('report_date')->limit(5)
                    ->get(['id', 'project_id', 'report_date', 'labour_count', 'status', 'progress_summary'])
                    ->map(fn ($d) => (array) $d + ['project' => $names[$d->project_id] ?? null])->all(),
            ];
        }

        if ($on('CRM')) {
            $out['sections']['crm'] = [
                'leads_by_status' => $live('leads')->selectRaw('status, COUNT(*) c')->groupBy('status')->pluck('c', 'status'),
                'new_this_week' => $live('leads')->where('created_at', '>=', now()->subDays(7))->count(),
                'open_pipeline_value' => (float) $live('opportunities')->where('status', 'open')->sum('estimated_value'),
                'my_leads' => $live('leads')->where('assigned_to', $user->id)->whereNotIn('status', ['won', 'lost'])->count(),
            ];
        }

        if ($on('FINANCE')) {
            $monthStart = now()->startOfMonth()->toDateString();
            $out['sections']['finance'] = [
                'collected_this_month' => (float) DB::table('payments_received')->whereNull('deleted_at')->whereDate('received_date', '>=', $monthStart)->sum('amount'),
                'spent_this_month' => (float) $live('expenses')->where('status', 'approved')->whereDate('expense_date', '>=', $monthStart)->sum('amount'),
                'overdue_invoices' => $live('invoices')->where('status', 'overdue')->count(),
                'pending_expenses' => $live('expenses')->where('status', 'pending')->count(),
                'recent_invoices' => $live('invoices')->orderByDesc('id')->limit(5)->get(['id', 'invoice_number', 'amount', 'status', 'due_date'])->all(),
            ];
        }

        if ($on('PROCUREMENT')) {
            $out['sections']['procurement'] = [
                'pending_requests' => $live('material_requests')->where('status', 'pending')->count(),
                'requisitions_awaiting' => $live('purchase_requisitions')->whereIn('status', ['draft', 'pending_approval'])->count(),
                'open_pos' => $live('purchase_orders')->whereIn('status', ['sent', 'acknowledged', 'partially_received'])->count(),
                'open_po_value' => (float) $live('purchase_orders')->whereIn('status', ['sent', 'acknowledged', 'partially_received'])->sum('total_amount'),
            ];
        }

        if ($on('SAFETY')) {
            $out['sections']['safety'] = [
                'open_incidents' => $live('safety_incidents')->whereNull('closed_at')->count(),
                'incidents_30d' => $live('safety_incidents')->where('occurred_at', '>=', now()->subDays(30))->count(),
            ];
        }

        if ($on('QUALITY')) {
            $out['sections']['quality'] = [
                'open_ncrs' => $live('ncrs')->whereNotIn('status', ['closed', 'resolved'])->count(),
            ];
        }

        if ($on('LABOUR')) {
            $today = now()->toDateString();
            $out['sections']['labour'] = [
                'headcount' => $live('labourers')->where('status', 'active')->count(),
                'present_today' => $live('attendance')->whereDate('date', $today)->whereIn('status', ['present', 'half_day'])->distinct()->count('labourer_id'),
            ];
        }

        if ($on('EQUIPMENT')) {
            $out['sections']['equipment'] = [
                'by_status' => $live('equipment_assets')->selectRaw('status, COUNT(*) c')->groupBy('status')->pluck('c', 'status'),
            ];
        }

        if ($on('EXECUTIVE_BI')) {
            $out['alerts'] = $live('ai_alerts')->where('resolved', false)->orderByDesc('generated_at')->limit(5)
                ->get(['id', 'project_id', 'severity', 'alert_type', 'message', 'generated_at'])
                ->map(fn ($a) => (array) $a + ['project' => $names[$a->project_id] ?? null])->all();
        }

        return $out;
    }
}
