<?php

declare(strict_types=1);

namespace App\Modules\Company\AI\Services;

use App\Models\User;
use App\Modules\Company\HR\Support\Hr;
use App\Modules\Company\Shared\Services\FeatureAccessService;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Read-only data tools the assistant can call. Every tool runs as the signed-in
 * user: module switches are honoured, money/people data is limited to leaders
 * (Super Admin / CEO / HR Manager / Project Manager), and nothing here writes.
 *
 * Each tool returns:  ['title' => string, 'kind' => 'table'|'kpis'|'text', 'columns' => [...], 'rows' => [...],
 *                      'kpis' => [{label,value}], 'link' => '/route', 'note' => string]
 */
final class AiTools
{
    private bool $leader;

    public function __construct(private readonly User $user, private readonly FeatureAccessService $access)
    {
        $this->leader = Hr::isAdmin($user) || Hr::isProjectManager($user);
    }

    /** Claude tool definitions (camelCase keys as the PHP SDK expects). */
    public static function definitions(): array
    {
        $entities = ['any', 'project', 'client', 'lead', 'vendor', 'material', 'employee', 'invoice', 'contractor', 'equipment', 'task'];
        $lists = ['overdue_invoices', 'unpaid_invoices', 'payments_received', 'pending_expenses', 'open_tasks', 'overdue_tasks', 'open_issues', 'safety_incidents', 'open_ncrs', 'leads', 'opportunities',
            'pending_material_requests', 'purchase_orders', 'low_stock', 'pending_leave', 'attendance_today', 'upcoming_milestones', 'delays', 'pending_running_bills'];

        return [
            [
                'name' => 'search_portal',
                'description' => 'Find records by name / code / phone / email across the portal (projects, clients, leads, vendors, materials, employees, invoices, contractors, equipment, tasks). Use English or the original spelling of names; try a shorter fragment if nothing is found.',
                'inputSchema' => ['type' => 'object', 'properties' => [
                    'query' => ['type' => 'string', 'description' => 'Text to look for, e.g. a name, code, phone number or invoice number'],
                    'entity' => ['type' => 'string', 'enum' => $entities, 'description' => 'Restrict to one kind of record; default any'],
                ], 'required' => ['query']],
            ],
            [
                'name' => 'get_summary',
                'description' => 'Headline numbers for an area of the business: projects, finance, sales (CRM pipeline), procurement, people (HR), inventory, safety, quality, equipment, labour, or overall.',
                'inputSchema' => ['type' => 'object', 'properties' => [
                    'area' => ['type' => 'string', 'enum' => ['overall', 'projects', 'finance', 'sales', 'procurement', 'people', 'inventory', 'safety', 'quality', 'equipment', 'labour']],
                ], 'required' => ['area']],
            ],
            [
                'name' => 'list_records',
                'description' => 'A table of records for common questions: overdue/unpaid invoices, payments received, pending expenses, open/overdue tasks, open issues, safety incidents, NCRs, leads, opportunities, pending material requests, purchase orders, low-stock materials, pending leave, today\'s attendance, upcoming milestones, delays, pending contractor bills.',
                'inputSchema' => ['type' => 'object', 'properties' => [
                    'list' => ['type' => 'string', 'enum' => $lists],
                    'project' => ['type' => 'string', 'description' => 'Optional project name or code fragment to filter by'],
                    'status' => ['type' => 'string', 'description' => 'Optional status filter (e.g. for leads: new, qualified, won, lost)'],
                    'limit' => ['type' => 'integer', 'description' => 'Max rows, default 15, max 30'],
                ], 'required' => ['list']],
            ],
            [
                'name' => 'project_status',
                'description' => 'Full status card for one project: progress, budget vs spent, invoiced/collected, delays, open issues, overdue tasks, staff on site, next milestones.',
                'inputSchema' => ['type' => 'object', 'properties' => [
                    'project' => ['type' => 'string', 'description' => 'Project name or code (partial is fine)'],
                ], 'required' => ['project']],
            ],
            [
                'name' => 'staff_locations',
                'description' => 'Where field staff are right now (latest GPS position, site, on/off duty). Only available to admins and project managers.',
                'inputSchema' => ['type' => 'object', 'properties' => (object) []],
            ],
        ];
    }

    public function run(string $name, array $in): array
    {
        try {
            return match ($name) {
                'search_portal' => $this->search((string) ($in['query'] ?? ''), (string) ($in['entity'] ?? 'any')),
                'get_summary' => $this->summary((string) ($in['area'] ?? 'overall')),
                'list_records' => $this->listRecords((string) ($in['list'] ?? ''), $in['project'] ?? null, $in['status'] ?? null, (int) ($in['limit'] ?? 15)),
                'project_status' => $this->projectStatus((string) ($in['project'] ?? '')),
                'staff_locations' => $this->staffLocations(),
                default => $this->text("Unknown tool {$name}"),
            };
        } catch (\Throwable $e) {
            report($e);

            return $this->text('That lookup failed: '.$e->getMessage());
        }
    }

    /* ------------------------------------------------------------------ search */

    private function search(string $q, string $entity): array
    {
        $q = trim($q);
        if ($q === '') {
            return $this->text('Empty search.');
        }
        $like = '%'.str_replace(['%', '_'], ['\\%', '\\_'], $q).'%';
        $rows = [];
        $add = function (string $type, $items, callable $map) use (&$rows) {
            foreach ($items as $i) {
                $rows[] = ['type' => $type] + $map($i);
            }
        };
        $want = fn (string $e) => $entity === 'any' || $entity === $e;
        $live = fn (string $t) => $this->has($t, 'deleted_at') ? DB::table($t)->whereNull('deleted_at') : DB::table($t);

        if ($want('project') && $this->on('PROJECT_EXECUTION')) {
            $add('Project', $live('projects')->where(fn ($w) => $w->where('name', 'like', $like)->orWhere('project_code', 'like', $like)->orWhere('site_address', 'like', $like))->limit(6)->get(['id', 'project_code', 'name', 'status']),
                fn ($r) => ['name' => $r->name, 'detail' => "{$r->project_code} · {$r->status}", 'link' => '/projects']);
        }
        if ($want('client') && $this->on('CRM')) {
            $add('Client', $live('clients')->where(fn ($w) => $w->where('name', 'like', $like)->orWhere('company_name', 'like', $like)->orWhere('email', 'like', $like)->orWhere('phone', 'like', $like)->orWhere('client_code', 'like', $like)->orWhere('gstin', 'like', $like))->limit(6)->get(['id', 'name', 'client_code', 'phone', 'status']),
                fn ($r) => ['name' => $r->name, 'detail' => trim("{$r->client_code} · {$r->phone} · {$r->status}", ' ·'), 'link' => "/clients/{$r->id}"]);
        }
        if ($want('lead') && $this->on('CRM')) {
            $add('Lead', $live('leads')->where(fn ($w) => $w->where('name', 'like', $like)->orWhere('lead_code', 'like', $like)->orWhere('phone', 'like', $like)->orWhere('email', 'like', $like))->limit(6)->get(['id', 'name', 'lead_code', 'status']),
                fn ($r) => ['name' => $r->name, 'detail' => "{$r->lead_code} · {$r->status}", 'link' => "/leads/{$r->id}"]);
        }
        if ($want('vendor') && $this->on('VENDOR')) {
            $add('Vendor', $live('vendors')->where(fn ($w) => $w->where('name', 'like', $like)->orWhere('code', 'like', $like)->orWhere('phone', 'like', $like)->orWhere('gstin', 'like', $like))->limit(6)->get(['id', 'name', 'code', 'status']),
                fn ($r) => ['name' => $r->name, 'detail' => trim("{$r->code} · {$r->status}", ' ·'), 'link' => '/vendors/vendors']);
        }
        if ($want('material') && $this->on('INVENTORY')) {
            $add('Material', $live('material_master')->where(fn ($w) => $w->where('name', 'like', $like)->orWhere('code', 'like', $like))->limit(6)->get(['id', 'name', 'code', 'unit']),
                fn ($r) => ['name' => $r->name, 'detail' => "{$r->code} · {$r->unit}", 'link' => '/inventory/materials']);
        }
        if ($want('employee') && $this->on('HR')) {
            $visible = Hr::visibleEmployeeIds($this->user);
            $add('Employee', $live('employees')->when($visible !== null, fn ($b) => $b->whereIn('id', $visible))->where(fn ($w) => $w->where('name', 'like', $like)->orWhere('employee_code', 'like', $like)->orWhere('phone', 'like', $like)->orWhere('email', 'like', $like))->limit(6)->get(['id', 'name', 'employee_code', 'status']),
                fn ($r) => ['name' => $r->name, 'detail' => "{$r->employee_code} · {$r->status}", 'link' => '/hr']);
        }
        if ($want('invoice') && $this->on('FINANCE') && $this->leader) {
            $add('Invoice', $live('invoices')->where('invoice_number', 'like', $like)->limit(6)->get(['id', 'invoice_number', 'amount', 'status']),
                fn ($r) => ['name' => $r->invoice_number, 'detail' => '₹'.number_format((float) $r->amount).' · '.$r->status, 'link' => '/finance']);
        }
        if ($want('contractor') && $this->on('CONTRACTOR')) {
            $add('Contractor', $live('contractors')->where(fn ($w) => $w->where('name', 'like', $like)->orWhere('trade_type', 'like', $like))->limit(6)->get(['id', 'name', 'trade_type']),
                fn ($r) => ['name' => $r->name, 'detail' => (string) $r->trade_type, 'link' => '/contractors']);
        }
        if ($want('equipment') && $this->on('EQUIPMENT')) {
            $add('Equipment', $live('equipment_assets')->where(fn ($w) => $w->where('name', 'like', $like)->orWhere('code', 'like', $like)->orWhere('registration_no', 'like', $like))->limit(6)->get(['id', 'name', 'code', 'status']),
                fn ($r) => ['name' => $r->name, 'detail' => "{$r->code} · {$r->status}", 'link' => '/equipment/operations']);
        }
        if ($want('task') && $this->on('PROJECT_EXECUTION')) {
            $add('Task', $live('tasks')->where('title', 'like', $like)->when(! $this->leader, fn ($b) => $b->where('assigned_to', $this->user->id))->limit(6)->get(['id', 'title', 'status', 'due_date']),
                fn ($r) => ['name' => $r->title, 'detail' => $r->status.($r->due_date ? ' · due '.substr((string) $r->due_date, 0, 10) : ''), 'link' => '/projects']);
        }

        return $this->table("Search results for “{$q}”", ['type' => 'Type', 'name' => 'Name', 'detail' => 'Details'], $rows, null, $rows ? null : 'No matching records.');
    }

    /* ----------------------------------------------------------------- summary */

    private function summary(string $area): array
    {
        $live = fn (string $t) => $this->has($t, 'deleted_at') ? DB::table($t)->whereNull('deleted_at') : DB::table($t);
        $money = fn ($v) => '₹'.number_format((float) $v);
        $k = [];
        $areas = $area === 'overall' ? ['projects', 'sales', 'finance', 'people', 'safety'] : [$area];

        foreach ($areas as $a) {
            switch ($a) {
                case 'projects':
                    if (! $this->on('PROJECT_EXECUTION')) { break; }
                    $k[] = ['label' => 'Active projects', 'value' => $live('projects')->where('status', 'active')->count()];
                    $k[] = ['label' => 'Projects in planning', 'value' => $live('projects')->where('status', 'planning')->count()];
                    $k[] = ['label' => 'Open issues', 'value' => $live('issues')->whereIn('status', ['open', 'in_progress'])->count()];
                    $k[] = ['label' => 'Overdue tasks', 'value' => $live('tasks')->whereIn('status', ['open', 'in_progress'])->whereDate('due_date', '<', now())->count()];
                    $k[] = ['label' => 'Total delay days', 'value' => (int) DB::table('delays')->sum('delay_days')];
                    break;
                case 'finance':
                    if (! $this->on('FINANCE') || ! $this->leader) { $k[] = ['label' => 'Finance', 'value' => 'Not available for your role']; break; }
                    $inv = (float) $live('invoices')->where('status', '!=', 'draft')->sum('amount');
                    $col = (float) DB::table('payments_received')->whereNull('deleted_at')->sum('amount');
                    $exp = (float) $live('expenses')->where('status', 'approved')->sum('amount');
                    $k[] = ['label' => 'Invoiced', 'value' => $money($inv)];
                    $k[] = ['label' => 'Collected', 'value' => $money($col)];
                    $k[] = ['label' => 'Outstanding receivable', 'value' => $money($inv - $col)];
                    $k[] = ['label' => 'Approved expenses', 'value' => $money($exp)];
                    $k[] = ['label' => 'Overdue invoices', 'value' => $live('invoices')->where('status', 'overdue')->count()];
                    $k[] = ['label' => 'Expenses awaiting approval', 'value' => $live('expenses')->where('status', 'pending')->count()];
                    break;
                case 'sales':
                    if (! $this->on('CRM')) { break; }
                    $k[] = ['label' => 'Leads (all)', 'value' => $live('leads')->count()];
                    $k[] = ['label' => 'New leads (7 days)', 'value' => $live('leads')->where('created_at', '>=', now()->subDays(7))->count()];
                    $k[] = ['label' => 'Open pipeline value', 'value' => $money($live('opportunities')->where('status', 'open')->sum('estimated_value'))];
                    $won = $live('leads')->where('status', 'won')->count();
                    $lost = $live('leads')->where('status', 'lost')->count();
                    $k[] = ['label' => 'Win rate', 'value' => ($won + $lost) ? round($won / ($won + $lost) * 100).'%' : '—'];
                    $k[] = ['label' => 'Clients', 'value' => $live('clients')->count()];
                    break;
                case 'procurement':
                    if (! $this->on('PROCUREMENT')) { break; }
                    $k[] = ['label' => 'Pending material requests', 'value' => $live('material_requests')->where('status', 'pending')->count()];
                    $k[] = ['label' => 'Requisitions awaiting approval', 'value' => $live('purchase_requisitions')->where('status', 'pending_approval')->count()];
                    $k[] = ['label' => 'Open purchase orders', 'value' => $live('purchase_orders')->whereIn('status', ['sent', 'acknowledged', 'partially_received'])->count()];
                    if ($this->leader) { $k[] = ['label' => 'Open PO value', 'value' => $money($live('purchase_orders')->whereIn('status', ['sent', 'acknowledged', 'partially_received'])->sum('total_amount'))]; }
                    break;
                case 'people':
                    if (! $this->on('HR') || ! Hr::isAdmin($this->user)) { $k[] = ['label' => 'People data', 'value' => 'Not available for your role']; break; }
                    $today = now()->toDateString();
                    $k[] = ['label' => 'Current employees', 'value' => $live('employees')->whereIn('status', ['active', 'on_notice'])->count()];
                    $k[] = ['label' => 'Present today', 'value' => DB::table('hr_attendance')->where('date', $today)->whereIn('status', ['present', 'half_day'])->count()];
                    $k[] = ['label' => 'Pending leave requests', 'value' => DB::table('hr_leave_requests')->where('status', 'pending')->count()];
                    $k[] = ['label' => 'Field staff online (5 min)', 'value' => DB::table('hr_staff_locations')->where('recorded_at', '>=', now()->subMinutes(5))->distinct('user_id')->count('user_id')];
                    break;
                case 'inventory':
                    if (! $this->on('INVENTORY')) { break; }
                    $k[] = ['label' => 'Materials in master', 'value' => $live('material_master')->count()];
                    $k[] = ['label' => 'Low-stock lines on sites', 'value' => DB::table('site_inventory as s')->whereNull('s.deleted_at')->join('material_master as m', 'm.id', '=', 's.material_id')->where('m.reorder_level', '>', 0)->whereColumn('s.quantity_on_hand', '<=', 'm.reorder_level')->count()];
                    break;
                case 'safety':
                    if (! $this->on('SAFETY')) { break; }
                    $k[] = ['label' => 'Open incidents', 'value' => $live('safety_incidents')->whereNull('closed_at')->count()];
                    $k[] = ['label' => 'Incidents (30 days)', 'value' => $live('safety_incidents')->where('occurred_at', '>=', now()->subDays(30))->count()];
                    $k[] = ['label' => 'Lost-time incidents', 'value' => $live('safety_incidents')->where('lost_time', true)->count()];
                    break;
                case 'quality':
                    if (! $this->on('QUALITY')) { break; }
                    $k[] = ['label' => 'Open NCRs', 'value' => $live('ncrs')->whereNotIn('status', ['closed', 'resolved'])->count()];
                    $k[] = ['label' => 'Inspections', 'value' => $live('inspections')->count()];
                    break;
                case 'equipment':
                    if (! $this->on('EQUIPMENT')) { break; }
                    $k[] = ['label' => 'Equipment assets', 'value' => $live('equipment_assets')->count()];
                    foreach ($live('equipment_assets')->groupBy('status')->selectRaw('status, COUNT(*) c')->pluck('c', 'status') as $s => $c) {
                        $k[] = ['label' => 'Equipment '.str_replace('_', ' ', (string) $s), 'value' => $c];
                    }
                    break;
                case 'labour':
                    if (! $this->on('LABOUR')) { break; }
                    $k[] = ['label' => 'Labourers (active)', 'value' => $live('labourers')->where('status', 'active')->count()];
                    $k[] = ['label' => 'Present today', 'value' => $live('attendance')->whereDate('date', now())->whereIn('status', ['present', 'half_day'])->distinct()->count('labourer_id')];
                    break;
            }
        }

        return ['title' => ucfirst($area).' summary', 'kind' => 'kpis', 'kpis' => $k, 'link' => $this->areaLink($area), 'note' => $k ? null : 'This area is switched off or not available to you.'];
    }

    /* ------------------------------------------------------------- list_records */

    private function listRecords(string $list, ?string $project, ?string $status, int $limit): array
    {
        $limit = max(1, min(30, $limit ?: 15));
        $live = fn (string $t) => $this->has($t, 'deleted_at') ? DB::table($t)->whereNull('deleted_at') : DB::table($t);
        $pids = $project ? $live('projects')->where(fn ($w) => $w->where('name', 'like', "%{$project}%")->orWhere('project_code', 'like', "%{$project}%"))->pluck('id')->all() : null;
        $pn = DB::table('projects')->pluck('name', 'id');
        $scope = fn ($q, string $col = 'project_id') => $pids !== null ? $q->whereIn($col, $pids ?: [0]) : $q;
        $inr = fn ($v) => '₹'.number_format((float) $v);
        $d = fn ($v) => $v ? substr((string) $v, 0, 10) : '—';
        $needFinance = in_array($list, ['overdue_invoices', 'unpaid_invoices', 'payments_received', 'pending_expenses', 'pending_running_bills'], true);
        if ($needFinance && (! $this->leader || ! $this->on('FINANCE') && ! $this->on('CONTRACTOR'))) {
            return $this->text('Financial records are limited to admins, the CEO and project managers.');
        }

        switch ($list) {
            case 'overdue_invoices':
            case 'unpaid_invoices':
                $paid = DB::table('payments_received')->whereNull('deleted_at')->groupBy('invoice_id')->selectRaw('invoice_id, SUM(amount) v')->pluck('v', 'invoice_id');
                $cl = DB::table('clients')->pluck('name', 'id');
                $q = $scope($live('invoices')->whereIn('status', $list === 'overdue_invoices' ? ['overdue'] : ['sent', 'partially_paid', 'overdue']));
                $rows = $q->orderBy('due_date')->limit($limit)->get()->map(fn ($i) => ['invoice' => $i->invoice_number, 'client' => $cl[$i->client_id] ?? '—', 'project' => $pn[$i->project_id] ?? '—', 'due' => $d($i->due_date), 'balance' => $inr((float) $i->amount - (float) ($paid[$i->id] ?? 0)), 'status' => $i->status])->all();

                return $this->table($list === 'overdue_invoices' ? 'Overdue invoices' : 'Unpaid invoices', ['invoice' => 'Invoice', 'client' => 'Client', 'project' => 'Project', 'due' => 'Due', 'balance' => 'Balance', 'status' => 'Status'], $rows, '/finance');
            case 'payments_received':
                $rows = DB::table('payments_received as p')->whereNull('p.deleted_at')->join('invoices as i', 'i.id', '=', 'p.invoice_id')->orderByDesc('p.received_date')->limit($limit)->get(['i.invoice_number', 'p.amount', 'p.received_date', 'p.mode'])
                    ->map(fn ($p) => ['invoice' => $p->invoice_number, 'amount' => $inr($p->amount), 'date' => $d($p->received_date), 'mode' => (string) $p->mode])->all();

                return $this->table('Recent payments received', ['invoice' => 'Invoice', 'amount' => 'Amount', 'date' => 'Date', 'mode' => 'Mode'], $rows, '/finance');
            case 'pending_expenses':
                $rows = $scope($live('expenses')->where('status', $status ?: 'pending'))->orderByDesc('id')->limit($limit)->get()->map(fn ($e) => ['project' => $pn[$e->project_id] ?? '—', 'category' => str_replace('_', ' ', (string) $e->category), 'amount' => $inr($e->amount), 'date' => $d($e->expense_date), 'note' => (string) $e->description])->all();

                return $this->table('Expenses awaiting approval', ['project' => 'Project', 'category' => 'Category', 'amount' => 'Amount', 'date' => 'Date', 'note' => 'Note'], $rows, '/finance');
            case 'open_tasks':
            case 'overdue_tasks':
                $q = $scope($live('tasks')->whereIn('status', ['open', 'in_progress']))->when($list === 'overdue_tasks', fn ($b) => $b->whereDate('due_date', '<', now()))->when(! $this->leader, fn ($b) => $b->where('assigned_to', $this->user->id));
                $un = DB::table('users')->pluck('name', 'id');
                $rows = $q->orderByRaw('due_date IS NULL, due_date')->limit($limit)->get()->map(fn ($t) => ['task' => $t->title, 'project' => $pn[$t->project_id] ?? '—', 'assignee' => $un[$t->assigned_to] ?? '—', 'due' => $d($t->due_date), 'status' => $t->status])->all();

                return $this->table($list === 'overdue_tasks' ? 'Overdue tasks' : 'Open tasks', ['task' => 'Task', 'project' => 'Project', 'assignee' => 'Assignee', 'due' => 'Due', 'status' => 'Status'], $rows, '/projects');
            case 'open_issues':
                $rows = $scope($live('issues')->whereIn('status', ['open', 'in_progress']))->orderByDesc('id')->limit($limit)->get()->map(fn ($i) => ['issue' => $i->title, 'project' => $pn[$i->project_id] ?? '—', 'severity' => (string) $i->severity, 'status' => $i->status])->all();

                return $this->table('Open issues', ['issue' => 'Issue', 'project' => 'Project', 'severity' => 'Severity', 'status' => 'Status'], $rows, '/projects');
            case 'safety_incidents':
                $rows = $scope($live('safety_incidents'))->when($status === 'open', fn ($b) => $b->whereNull('closed_at'))->orderByDesc('occurred_at')->limit($limit)->get()->map(fn ($i) => ['no' => $i->incident_no, 'project' => $pn[$i->project_id] ?? '—', 'type' => str_replace('_', ' ', (string) $i->type), 'severity' => (string) $i->severity, 'date' => $d($i->occurred_at), 'status' => $i->status])->all();

                return $this->table('Safety incidents', ['no' => 'No.', 'project' => 'Project', 'type' => 'Type', 'severity' => 'Severity', 'date' => 'Date', 'status' => 'Status'], $rows, '/safety');
            case 'open_ncrs':
                $rows = $scope($live('ncrs')->whereNotIn('status', ['closed', 'resolved']))->orderByDesc('id')->limit($limit)->get()->map(fn ($n) => ['ncr' => '#'.$n->id, 'project' => $pn[$n->project_id] ?? '—', 'description' => (string) $n->description, 'severity' => (string) $n->severity, 'status' => $n->status])->all();

                return $this->table('Open NCRs', ['ncr' => 'NCR', 'project' => 'Project', 'description' => 'Description', 'severity' => 'Severity', 'status' => 'Status'], $rows, '/projects');
            case 'leads':
                // "open" = still in play (neither won nor lost).
                $base = $live('leads')->when($status === 'open', fn ($b) => $b->whereNotIn('status', ['won', 'lost']))
                    ->when($status && $status !== 'open', fn ($b) => $b->where('status', $status));
                $total = (clone $base)->count();
                $rows = $base->orderByDesc('id')->limit($limit)->get()->map(fn ($l) => ['code' => $l->lead_code, 'name' => $l->name, 'phone' => (string) $l->phone, 'status' => $l->status, 'value' => $l->estimated_value !== null && (float) $l->estimated_value > 0 ? $inr($l->estimated_value) : '—'])->all();
                $res = $this->table('Leads'.($status ? " ({$status})" : ''), ['code' => 'Code', 'name' => 'Name', 'phone' => 'Phone', 'status' => 'Status', 'value' => 'Est. value'], $rows, '/leads', $total > count($rows) ? 'Showing '.count($rows)." of {$total}." : null);
                $res['count'] = $total;

                return $res;
            case 'opportunities':
                $rows = $live('opportunities')->when($status, fn ($b) => $b->where('status', $status))->orderByDesc('id')->limit($limit)->get()->map(fn ($o) => ['no' => $o->opportunity_number, 'title' => $o->title, 'stage' => (string) $o->stage, 'value' => $inr($o->estimated_value), 'status' => $o->status])->all();

                return $this->table('Opportunities', ['no' => 'No.', 'title' => 'Title', 'stage' => 'Stage', 'value' => 'Value', 'status' => 'Status'], $rows, '/leads');
            case 'pending_material_requests':
                $rows = DB::table('material_requests as r')->whereNull('r.deleted_at')->join('material_master as m', 'm.id', '=', 'r.material_id')->where('r.status', 'pending')->when($pids !== null, fn ($b) => $b->whereIn('r.project_id', $pids ?: [0]))->orderByDesc('r.id')->limit($limit)
                    ->get(['r.project_id', 'm.name', 'm.unit', 'r.quantity', 'r.required_by_date'])->map(fn ($r) => ['project' => $pn[$r->project_id] ?? '—', 'material' => $r->name, 'qty' => (float) $r->quantity.' '.$r->unit, 'needed_by' => $d($r->required_by_date)])->all();

                return $this->table('Pending material requests', ['project' => 'Project', 'material' => 'Material', 'qty' => 'Quantity', 'needed_by' => 'Needed by'], $rows, '/procurement');
            case 'purchase_orders':
                $rows = DB::table('purchase_orders as p')->whereNull('p.deleted_at')->join('vendors as v', 'v.id', '=', 'p.vendor_id')->when($status, fn ($b) => $b->where('p.status', $status))->orderByDesc('p.id')->limit($limit)->get(['p.po_number', 'v.name as vendor', 'p.total_amount', 'p.status'])
                    ->map(fn ($p) => ['po' => $p->po_number, 'vendor' => $p->vendor, 'amount' => $inr($p->total_amount), 'status' => $p->status])->all();

                return $this->table('Purchase orders', ['po' => 'PO', 'vendor' => 'Vendor', 'amount' => 'Amount', 'status' => 'Status'], $rows, '/procurement');
            case 'low_stock':
                $rows = DB::table('site_inventory as s')->whereNull('s.deleted_at')->join('material_master as m', 'm.id', '=', 's.material_id')->where('m.reorder_level', '>', 0)->whereColumn('s.quantity_on_hand', '<=', 'm.reorder_level')->when($pids !== null, fn ($b) => $b->whereIn('s.project_id', $pids ?: [0]))->limit($limit)
                    ->get(['s.project_id', 'm.name', 'm.unit', 's.quantity_on_hand', 'm.reorder_level'])->map(fn ($s) => ['project' => $pn[$s->project_id] ?? '—', 'material' => $s->name, 'on_hand' => (float) $s->quantity_on_hand.' '.$s->unit, 'reorder_at' => (float) $s->reorder_level])->all();

                return $this->table('Low-stock materials', ['project' => 'Project', 'material' => 'Material', 'on_hand' => 'On hand', 'reorder_at' => 'Reorder at'], $rows, '/inventory/materials');
            case 'pending_leave':
                if (! $this->on('HR')) { return $this->text('HR is switched off.'); }
                $visible = Hr::visibleEmployeeIds($this->user);
                $rows = DB::table('hr_leave_requests as l')->join('employees as e', 'e.id', '=', 'l.employee_id')->join('hr_leave_types as t', 't.id', '=', 'l.leave_type_id')->where('l.status', 'pending')->when($visible !== null, fn ($b) => $b->whereIn('l.employee_id', $visible))->limit($limit)
                    ->get(['e.name', 't.name as type', 'l.from_date', 'l.to_date', 'l.days'])->map(fn ($l) => ['employee' => $l->name, 'type' => $l->type, 'from' => $d($l->from_date), 'to' => $d($l->to_date), 'days' => (float) $l->days])->all();

                return $this->table('Pending leave requests', ['employee' => 'Employee', 'type' => 'Type', 'from' => 'From', 'to' => 'To', 'days' => 'Days'], $rows, '/hr');
            case 'attendance_today':
                if (! $this->on('HR')) { return $this->text('HR is switched off.'); }
                $visible = Hr::visibleEmployeeIds($this->user);
                $rows = DB::table('hr_attendance as a')->join('employees as e', 'e.id', '=', 'a.employee_id')->whereDate('a.date', now())->when($visible !== null, fn ($b) => $b->whereIn('a.employee_id', $visible))->orderBy('e.name')->limit($limit)
                    ->get(['e.name', 'a.status', 'a.check_in_at', 'a.check_out_at', 'a.is_late', 'a.project_id'])->map(fn ($a) => ['employee' => $a->name, 'status' => $a->status.($a->is_late ? ' (late)' : ''), 'in' => $a->check_in_at ? substr((string) $a->check_in_at, 11, 5) : '—', 'out' => $a->check_out_at ? substr((string) $a->check_out_at, 11, 5) : '—', 'site' => $pn[$a->project_id] ?? '—'])->all();

                return $this->table("Attendance today", ['employee' => 'Employee', 'status' => 'Status', 'in' => 'In', 'out' => 'Out', 'site' => 'Site'], $rows, '/hr');
            case 'upcoming_milestones':
                $rows = $scope(DB::table('milestones')->whereIn('status', ['pending', 'delayed']))->orderBy('target_date')->limit($limit)->get()->map(fn ($m) => ['milestone' => $m->name, 'project' => $pn[$m->project_id] ?? '—', 'target' => $d($m->target_date), 'status' => ($m->target_date && $m->target_date < now()->toDateString()) ? 'overdue' : $m->status])->all();

                return $this->table('Upcoming milestones', ['milestone' => 'Milestone', 'project' => 'Project', 'target' => 'Target date', 'status' => 'Status'], $rows, '/projects');
            case 'delays':
                $rows = $scope(DB::table('delays'))->orderByDesc('id')->limit($limit)->get()->map(fn ($x) => ['project' => $pn[$x->project_id] ?? '—', 'reason' => (string) $x->reason, 'days' => (int) $x->delay_days])->all();

                return $this->table('Schedule delays', ['project' => 'Project', 'reason' => 'Reason', 'days' => 'Days'], $rows, '/projects');
            case 'pending_running_bills':
                $rows = DB::table('running_bills as b')->join('work_orders as w', 'w.id', '=', 'b.work_order_id')->join('contractors as c', 'c.id', '=', 'w.contractor_id')->where('b.status', 'submitted')->when($pids !== null, fn ($q) => $q->whereIn('w.project_id', $pids ?: [0]))->limit($limit)
                    ->get(['c.name as contractor', 'w.project_id', 'b.bill_number', 'b.amount_claimed'])->map(fn ($b) => ['contractor' => $b->contractor, 'project' => $pn[$b->project_id] ?? '—', 'bill' => $b->bill_number, 'claimed' => $inr($b->amount_claimed)])->all();

                return $this->table('Contractor bills awaiting approval', ['contractor' => 'Contractor', 'project' => 'Project', 'bill' => 'Bill', 'claimed' => 'Claimed'], $rows, '/contractors');
        }

        return $this->text('I do not have that list.');
    }

    /* ----------------------------------------------------------- project_status */

    private function projectStatus(string $name): array
    {
        $p = DB::table('projects')->whereNull('deleted_at')->where(fn ($w) => $w->where('name', 'like', "%{$name}%")->orWhere('project_code', 'like', "%{$name}%"))->first();
        if (! $p) {
            return $this->text("No project matches “{$name}”.");
        }
        $money = fn ($v) => '₹'.number_format((float) $v);
        $k = [['label' => 'Project', 'value' => "{$p->name} ({$p->project_code})"], ['label' => 'Status', 'value' => $p->status], ['label' => 'Due', 'value' => $p->end_date ? substr((string) $p->end_date, 0, 10) : '—']];
        $prog = DB::table('progress_updates as pu')->joinSub(DB::table('progress_updates')->selectRaw('MAX(id) mid')->groupBy('activity_id'), 'm', 'm.mid', '=', 'pu.id')->where('pu.project_id', $p->id)->avg('pu.percent_complete');
        $k[] = ['label' => 'Progress', 'value' => $prog !== null ? round((float) $prog, 1).'%' : '—'];
        if ($this->leader && $this->on('FINANCE')) {
            $inv = (float) DB::table('invoices')->whereNull('deleted_at')->where('project_id', $p->id)->where('status', '!=', 'draft')->sum('amount');
            $col = (float) DB::table('payments_received as pr')->join('invoices as i', 'i.id', '=', 'pr.invoice_id')->whereNull('pr.deleted_at')->where('i.project_id', $p->id)->sum('pr.amount');
            $k[] = ['label' => 'Budget', 'value' => $money(DB::table('budgets')->whereNull('deleted_at')->where('project_id', $p->id)->sum('total_budget'))];
            $k[] = ['label' => 'Spent (approved)', 'value' => $money(DB::table('expenses')->whereNull('deleted_at')->where('project_id', $p->id)->where('status', 'approved')->sum('amount'))];
            $k[] = ['label' => 'Invoiced', 'value' => $money($inv)];
            $k[] = ['label' => 'Collected', 'value' => $money($col)];
        }
        $k[] = ['label' => 'Delay days', 'value' => (int) DB::table('delays')->where('project_id', $p->id)->sum('delay_days')];
        $k[] = ['label' => 'Open issues', 'value' => DB::table('issues')->whereNull('deleted_at')->where('project_id', $p->id)->whereIn('status', ['open', 'in_progress'])->count()];
        $k[] = ['label' => 'Overdue tasks', 'value' => DB::table('tasks')->whereNull('deleted_at')->where('project_id', $p->id)->whereIn('status', ['open', 'in_progress'])->whereDate('due_date', '<', now())->count()];
        if ($this->on('HR')) {
            $k[] = ['label' => 'Staff on site now', 'value' => DB::table('hr_attendance')->whereDate('date', now())->where('project_id', $p->id)->whereNotNull('check_in_at')->whereNull('check_out_at')->count()];
        }
        $ms = DB::table('milestones')->where('project_id', $p->id)->whereIn('status', ['pending', 'delayed'])->orderBy('target_date')->limit(3)->get(['name', 'target_date']);
        foreach ($ms as $m) {
            $k[] = ['label' => 'Next milestone', 'value' => $m->name.' — '.substr((string) $m->target_date, 0, 10)];
        }

        return ['title' => 'Project status: '.$p->name, 'kind' => 'kpis', 'kpis' => $k, 'link' => '/projects', 'note' => null];
    }

    /* --------------------------------------------------------- staff_locations */

    private function staffLocations(): array
    {
        if (! $this->on('HR') || ! (Hr::isAdmin($this->user) || Hr::isProjectManager($this->user))) {
            return $this->text('Live staff locations are available to admins, the CEO, HR and project managers.');
        }
        $visible = Hr::visibleEmployeeIds($this->user);
        $latest = DB::table('hr_staff_locations')->where('recorded_at', '>=', now()->subHours(24))->groupBy('user_id')->selectRaw('MAX(id) mid');
        $pn = DB::table('projects')->pluck('name', 'id');
        $rows = DB::table('hr_staff_locations as l')->joinSub($latest, 'm', 'm.mid', '=', 'l.id')->join('employees as e', 'e.id', '=', 'l.employee_id')->whereNull('e.deleted_at')->when($visible !== null, fn ($q) => $q->whereIn('e.id', $visible))->orderByDesc('l.recorded_at')->get(['e.name', 'l.lat', 'l.lng', 'l.recorded_at', 'l.project_id'])
            ->map(function ($r) {
                $age = (int) Carbon::parse($r->recorded_at)->diffInMinutes(now());
                $geo = Hr::geofence($r->project_id ? (int) $r->project_id : null, (float) $r->lat, (float) $r->lng);

                return ['employee' => $r->name, 'status' => $age <= 5 ? 'online' : ($age <= 30 ? 'idle' : 'offline'), 'last_seen' => $age < 1 ? 'just now' : "{$age} min ago", 'site' => 'x', 'from_site' => $geo['distance_m'] !== null ? $geo['distance_m'].' m'.($geo['inside'] ? ' (inside)' : ' (OUTSIDE)') : '—'] + ['pid' => $r->project_id];
            })->map(function ($r) use ($pn) { $r['site'] = $pn[$r['pid']] ?? '—'; unset($r['pid']); return $r; })->all();

        return $this->table('Field staff — latest locations', ['employee' => 'Employee', 'status' => 'Presence', 'last_seen' => 'Last seen', 'site' => 'Site', 'from_site' => 'From site'], $rows, '/hr', $rows ? null : 'Nobody is sharing location right now.');
    }

    /* ----------------------------------------------------------------- helpers */

    private function on(string $module): bool
    {
        return $this->access->isModuleEnabled($module);
    }

    private function has(string $table, string $col): bool
    {
        static $cache = [];

        return $cache["{$table}.{$col}"] ??= \Illuminate\Support\Facades\Schema::hasColumn($table, $col);
    }

    private function areaLink(string $area): ?string
    {
        return ['projects' => '/projects', 'finance' => '/finance', 'sales' => '/leads', 'procurement' => '/procurement', 'people' => '/hr', 'inventory' => '/inventory/materials', 'safety' => '/safety', 'quality' => '/projects', 'equipment' => '/equipment/operations', 'labour' => '/labour/labourers', 'overall' => '/executive'][$area] ?? null;
    }

    private function table(string $title, array $columns, array $rows, ?string $link, ?string $note = null): array
    {
        return ['title' => $title, 'kind' => 'table', 'columns' => $columns, 'rows' => $rows, 'link' => $link, 'note' => $note ?? (count($rows) ? null : 'No records found.'), 'count' => count($rows)];
    }

    private function text(string $msg): array
    {
        return ['title' => '', 'kind' => 'text', 'note' => $msg];
    }
}
