import { Badge, EmptyState, StatusBadge, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import { Bar as ProgressBar } from '../../finance/components/shared';
import {
  ChartCard, ColumnChart, fmtCompact, fmtDay, fmtInr, fmtMonth, fmtNum, HBarChart, KpiTile, NoData, SERIES, STATUS, TrendChart,
} from '../../shared/components/charts/charts';
import { humanize } from '../../shared/utils/format';
import { useResolveAiAlertMutation } from '../api/executiveBiApi';
import type { ExecProject, ExecutiveOverview } from '../types/executive-bi.types';

const n = (v: unknown) => Number(v ?? 0);
const pct = (v: number | null) => (v === null ? '—' : `${v}%`);
const rec = (o: Record<string, number>, key = 'label') => Object.entries(o ?? {}).map(([k, v]) => ({ [key]: k, value: v }));
const grid = 'grid gap-4';
const SEV_COLOR: Record<string, string> = { critical: STATUS.critical, high: STATUS.critical, major: STATUS.critical, warning: STATUS.warning, medium: STATUS.warning, moderate: STATUS.warning, info: SERIES[0], low: SERIES[0], minor: SERIES[0] };
const sevColor = (k: unknown) => SEV_COLOR[String(k).toLowerCase()] ?? STATUS.neutral;
const healthTone = { good: 'green', warning: 'amber', critical: 'rust' } as const;
const healthIcon = { good: '✓', warning: '!', critical: '✕' } as const;

function ProjectsTable({ rows }: { rows: ExecProject[] }) {
  if (!rows.length) return <EmptyState title="No projects yet" />;
  return (
    <Table>
      <Thead><tr><Th>Project</Th><Th>Status</Th><Th>Progress</Th><Th>Budget</Th><Th>Spent</Th><Th>Invoiced</Th><Th>Collected</Th><Th>Delay (d)</Th><Th>Issues</Th><Th>Health</Th></tr></Thead>
      <Tbody>
        {rows.map((p) => (
          <Tr key={p.id}>
            <Td><span className="font-medium">{p.name}</span><span className="block text-xs text-[--steel]">{p.code}</span></Td>
            <Td><StatusBadge status={p.status} /></Td>
            <Td className="min-w-[110px]">{p.progress_pct !== null ? <><span className="text-xs">{p.progress_pct}%</span><ProgressBar value={p.progress_pct} max={100} tone="green" /></> : <span className="text-[--steel]">—</span>}</Td>
            <Td>{p.budget ? fmtCompact(p.budget) : '—'}</Td>
            <Td className="min-w-[110px]">{fmtCompact(p.spent)}{p.budget > 0 && <ProgressBar value={p.spent} max={p.budget} tone={p.spent > p.budget ? 'rust' : 'navy'} />}</Td>
            <Td>{fmtCompact(p.invoiced)}</Td>
            <Td>{fmtCompact(p.collected)}</Td>
            <Td className={p.delay_days > 0 ? 'text-[--rust] font-medium' : ''}>{p.delay_days}</Td>
            <Td>{p.open_issues}</Td>
            <Td><Badge tone={healthTone[p.health]}>{healthIcon[p.health]} {p.health}</Badge></Td>
          </Tr>
        ))}
      </Tbody>
    </Table>
  );
}

/* --------------------------------------------------------------- Overview */

export function OverviewTab({ d }: { d: ExecutiveOverview }) {
  const k = d.kpis;
  const status = rec(d.projects_by_status, 'status');
  const cats = d.expense_by_category.map((c) => ({ category: humanize(c.category), total: n(c.total) }));
  const trend = d.trend.map((t) => ({ ...t }));
  return (
    <div className="space-y-6">
      <div className={`${grid} grid-cols-2 lg:grid-cols-3 xl:grid-cols-6`}>
        <KpiTile label="Total invoiced" value={fmtCompact(k.invoiced)} sub="excl. drafts" />
        <KpiTile label="Collected" value={fmtCompact(k.collected)} sub={`${pct(k.collection_rate_pct)} of invoiced`} tone="good" />
        <KpiTile label="Expenses (approved)" value={fmtCompact(k.expenses)} tone="warning" />
        <KpiTile label="Net cash" value={fmtCompact(k.net_cash)} sub="collected − expenses" tone={k.net_cash >= 0 ? 'good' : 'critical'} />
        <KpiTile label="Gross margin" value={pct(k.gross_margin_pct)} sub="(invoiced − expenses) / invoiced" tone={(k.gross_margin_pct ?? 0) >= 0 ? 'good' : 'critical'} />
        <KpiTile label="Active projects" value={`${k.active_projects} / ${k.total_projects}`} sub={`${k.clients} clients · ${k.vendors} vendors`} />
      </div>

      <div className={`${grid} lg:grid-cols-3`}>
        <ChartCard className="lg:col-span-2" title="Revenue, collections & expenses" subtitle={`Last ${d.filters.months} months`}
          legend={[{ label: 'Invoiced', color: SERIES[0] }, { label: 'Collected', color: SERIES[1] }, { label: 'Expenses', color: SERIES[2] }]}
          table={{ columns: ['Month', 'Invoiced', 'Collected', 'Expenses'], rows: trend.map((t) => [fmtMonth(t.month), fmtInr(t.invoiced), fmtInr(t.collected), fmtInr(t.expenses)]) }}>
          <TrendChart data={trend} xKey="month" series={[{ key: 'invoiced', label: 'Invoiced' }, { key: 'collected', label: 'Collected' }, { key: 'expenses', label: 'Expenses' }]} />
        </ChartCard>
        <ChartCard title="Projects by status" subtitle="Portfolio count"
          table={{ columns: ['Status', 'Projects'], rows: status.map((s) => [humanize(String(s.status)), s.value]) }}>
          {status.length ? <HBarChart data={status} labelKey="status" valueKey="value" name="Projects" /> : <NoData />}
        </ChartCard>
      </div>

      <div className={`${grid} lg:grid-cols-3`}>
        <ChartCard title="Approved expenses by category" className="lg:col-span-1"
          table={{ columns: ['Category', 'Amount'], rows: cats.map((c) => [c.category, fmtInr(c.total)]) }}>
          {cats.length ? <HBarChart data={cats} labelKey="category" valueKey="total" name="Spend" color={SERIES[1]} format={fmtCompact} /> : <NoData />}
        </ChartCard>
        <div className="lg:col-span-2 space-y-2">
          <h3 className="font-display text-[15px] font-semibold text-[--ink]">Project portfolio</h3>
          <ProjectsTable rows={d.projects} />
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Finance */

export function FinanceTab({ d }: { d: ExecutiveOverview }) {
  const k = d.kpis;
  const a = d.receivables_aging;
  const aging = [
    { bucket: 'Not due', value: a.current }, { bucket: '1–30 d', value: a.d1_30 }, { bucket: '31–60 d', value: a.d31_60 },
    { bucket: '61–90 d', value: a.d61_90 }, { bucket: '90+ d', value: a.d90_plus },
  ];
  const agingColor = (r: Record<string, unknown>) => ({ 'Not due': STATUS.good, '1–30 d': SERIES[3], '31–60 d': STATUS.warning, '61–90 d': STATUS.critical, '90+ d': '#8f2f08' }[String(r.bucket)] ?? STATUS.neutral);
  const budgetRows = d.projects.filter((p) => p.budget > 0 || p.spent > 0).map((p) => ({ name: p.code, budget: p.budget, spent: p.spent }));
  const util = k.budget_utilisation_pct;
  return (
    <div className="space-y-6">
      <div className={`${grid} grid-cols-2 lg:grid-cols-3 xl:grid-cols-6`}>
        <KpiTile label="Receivables" value={fmtCompact(k.receivables)} sub="unpaid invoice balance" tone="warning" />
        <KpiTile label="Overdue" value={fmtCompact(k.overdue_amount)} sub={`${k.overdue_invoices} invoice(s)`} tone={k.overdue_invoices ? 'critical' : 'good'} />
        <KpiTile label="Collection rate" value={pct(k.collection_rate_pct)} tone={(k.collection_rate_pct ?? 100) < 60 ? 'warning' : 'good'} />
        <KpiTile label="Budget used" value={pct(util)} sub={k.budget ? `of ${fmtCompact(k.budget)}` : 'no budgets set'} tone={util !== null && util > 100 ? 'critical' : util !== null && util > 90 ? 'warning' : 'good'} />
        <KpiTile label="Open PO value" value={fmtCompact(k.open_po_value)} sub={`${k.open_po_count} open PO(s)`} />
        <KpiTile label="Expenses to approve" value={k.pending_expense_approvals} tone={k.pending_expense_approvals ? 'warning' : 'good'} />
      </div>

      <div className={`${grid} lg:grid-cols-2`}>
        <ChartCard title="Receivables aging" subtitle="Unpaid balance by days past due"
          table={{ columns: ['Bucket', 'Balance'], rows: aging.map((x) => [x.bucket, fmtInr(x.value)]) }}>
          {aging.some((x) => x.value) ? <ColumnChart data={aging} xKey="bucket" series={[{ key: 'value', label: 'Balance' }]} colorByRow={agingColor} /> : <NoData text="No open receivables" />}
        </ChartCard>
        <ChartCard title="Monthly net cash" subtitle="Collected − approved expenses"
          table={{ columns: ['Month', 'Net cash'], rows: d.trend.map((t) => [fmtMonth(t.month), fmtInr(t.net)]) }}>
          <ColumnChart data={d.trend} xKey="month" xFormat={fmtMonth} series={[{ key: 'net', label: 'Net cash' }]} colorByRow={(r) => (n(r.net) >= 0 ? STATUS.good : STATUS.critical)} />
        </ChartCard>
      </div>

      <div className={`${grid} lg:grid-cols-2`}>
        <ChartCard title="Budget vs actual by project" legend={[{ label: 'Budget', color: SERIES[0] }, { label: 'Spent', color: SERIES[1] }]}
          table={{ columns: ['Project', 'Budget', 'Spent'], rows: budgetRows.map((r) => [r.name, fmtInr(r.budget), fmtInr(r.spent)]) }}>
          {budgetRows.length ? <ColumnChart data={budgetRows} xKey="name" series={[{ key: 'budget', label: 'Budget' }, { key: 'spent', label: 'Spent' }]} /> : <NoData />}
        </ChartCard>
        <div className="space-y-2">
          <h3 className="font-display text-[15px] font-semibold text-[--ink]">Largest outstanding invoices</h3>
          {!d.top_receivables.length ? <EmptyState title="Nothing outstanding" /> : (
            <Table>
              <Thead><tr><Th>Invoice</Th><Th>Client</Th><Th>Due</Th><Th>Balance</Th><Th>Status</Th></tr></Thead>
              <Tbody>{d.top_receivables.map((r) => (
                <Tr key={r.id}><Td>{r.invoice_number}</Td><Td>{r.client}</Td><Td>{r.due_date?.slice(0, 10) ?? '—'}</Td><Td>{fmtInr(r.balance)}</Td><Td><StatusBadge status={r.status} /></Td></Tr>
              ))}</Tbody>
            </Table>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- Operations */

export function OperationsTab({ d }: { d: ExecutiveOverview }) {
  const o = d.operations;
  const k = d.kpis;
  const tasks = rec(o.tasks_by_status, 'status');
  const issues = rec(o.issues_by_severity, 'severity');
  const equipment = rec(o.equipment_by_status, 'status');
  const att = o.attendance_14d;
  const openIssues = Object.values(o.issues_by_severity ?? {}).reduce((a, b) => a + b, 0);
  const presentToday = att[att.length - 1]?.present ?? 0;
  return (
    <div className="space-y-6">
      <div className={`${grid} grid-cols-2 lg:grid-cols-3 xl:grid-cols-6`}>
        <KpiTile label="Delay days (total)" value={fmtNum(o.delay_days_total)} tone={o.delay_days_total ? 'warning' : 'good'} />
        <KpiTile label="Overdue tasks" value={o.overdue_tasks} tone={o.overdue_tasks ? 'critical' : 'good'} />
        <KpiTile label="Open issues" value={openIssues} tone={openIssues ? 'warning' : 'good'} />
        <KpiTile label="Labour on roll" value={fmtNum(k.labour_headcount)} sub={`${presentToday} present today`} />
        <KpiTile label="Equipment assets" value={k.equipment_assets} />
        <KpiTile label="Milestones pending" value={n(o.milestones_by_status.pending) + n(o.milestones_by_status.delayed)} sub={`${n(o.milestones_by_status.achieved)} achieved`} />
      </div>

      <div className={`${grid} lg:grid-cols-2`}>
        <ChartCard title="Delay days by project" table={{ columns: ['Project', 'Days'], rows: o.delays_by_project.map((r) => [r.project, r.days]) }}>
          {o.delays_by_project.length ? <HBarChart data={o.delays_by_project} labelKey="project" valueKey="days" name="Delay days" color={STATUS.critical} /> : <NoData text="No delays logged" />}
        </ChartCard>
        <ChartCard title="Labour attendance" subtitle="Last 14 days" legend={[{ label: 'Present', color: SERIES[0] }, { label: 'Half day', color: SERIES[2] }, { label: 'Absent', color: SERIES[1] }]}
          table={{ columns: ['Date', 'Present', 'Half day', 'Absent'], rows: att.map((r) => [r.date, r.present, r.half_day, r.absent]) }}>
          <ColumnChart data={att} xKey="date" xFormat={fmtDay} stacked format={fmtNum}
            series={[{ key: 'present', label: 'Present' }, { key: 'half_day', label: 'Half day', color: SERIES[2] }, { key: 'absent', label: 'Absent', color: SERIES[1] }]} />
        </ChartCard>
      </div>

      <div className={`${grid} lg:grid-cols-3`}>
        <ChartCard title="Tasks by status" table={{ columns: ['Status', 'Tasks'], rows: tasks.map((t) => [humanize(String(t.status)), t.value]) }}>
          {tasks.length ? <HBarChart data={tasks} labelKey="status" valueKey="value" name="Tasks" color={SERIES[2]} /> : <NoData />}
        </ChartCard>
        <ChartCard title="Open issues by severity" table={{ columns: ['Severity', 'Issues'], rows: issues.map((t) => [String(t.severity), t.value]) }}>
          {issues.length ? <HBarChart data={issues} labelKey="severity" valueKey="value" name="Issues" colorByRow={(r) => sevColor(r.severity)} /> : <NoData text="No open issues" />}
        </ChartCard>
        <ChartCard title="Equipment by status" table={{ columns: ['Status', 'Assets'], rows: equipment.map((t) => [humanize(String(t.status)), t.value]) }}>
          {equipment.length ? <HBarChart data={equipment} labelKey="status" valueKey="value" name="Assets" color={SERIES[3]} /> : <NoData />}
        </ChartCard>
      </div>

      <div className={`${grid} lg:grid-cols-2`}>
        <div className="space-y-2">
          <h3 className="font-display text-[15px] font-semibold text-[--ink]">Upcoming & overdue milestones</h3>
          {!o.milestones.length ? <EmptyState title="No pending milestones" /> : (
            <Table>
              <Thead><tr><Th>Milestone</Th><Th>Project</Th><Th>Target</Th><Th>Status</Th></tr></Thead>
              <Tbody>{o.milestones.map((m) => (
                <Tr key={m.id}><Td>{m.name}</Td><Td>{m.project}</Td><Td className={m.overdue ? 'text-[--rust] font-medium' : ''}>{m.target_date?.slice(0, 10) ?? '—'}</Td><Td><StatusBadge status={m.overdue && m.status === 'pending' ? 'overdue' : m.status} /></Td></Tr>
              ))}</Tbody>
            </Table>
          )}
        </div>
        <div className="space-y-2">
          <h3 className="font-display text-[15px] font-semibold text-[--ink]">Delay reasons</h3>
          {!o.delay_reasons.length ? <EmptyState title="No delays logged" /> : (
            <Table>
              <Thead><tr><Th>Reason</Th><Th>Days lost</Th></tr></Thead>
              <Tbody>{o.delay_reasons.map((r, i) => <Tr key={i}><Td>{r.reason || '—'}</Td><Td>{n(r.days)}</Td></Tr>)}</Tbody>
            </Table>
          )}
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------- Sales & Procurement */

export function SalesProcurementTab({ d }: { d: ExecutiveOverview }) {
  const p = d.pipeline;
  const pr = d.procurement;
  const funnel = p.leads_by_status.map((l) => ({ stage: humanize(l.status), count: l.count }));
  const stageColor = (r: Record<string, unknown>) => (String(r.stage) === 'won' ? STATUS.good : String(r.stage) === 'lost' ? STATUS.critical : SERIES[0]);
  const totalLeads = p.leads_by_status.reduce((a, b) => a + b.count, 0);
  const poSpend = pr.monthly_spend.reduce((a, b) => a + b.spend, 0);
  return (
    <div className="space-y-6">
      <div className={`${grid} grid-cols-2 lg:grid-cols-3 xl:grid-cols-6`}>
        <KpiTile label="Leads" value={totalLeads} />
        <KpiTile label="Open pipeline" value={fmtCompact(p.open_pipeline_value)} sub="open opportunities" />
        <KpiTile label="Win rate" value={pct(p.win_rate_pct)} sub="won / (won + lost)" tone={(p.win_rate_pct ?? 100) < 30 ? 'warning' : 'good'} />
        <KpiTile label="PO spend" value={fmtCompact(poSpend)} sub={`last ${d.filters.months} months`} />
        <KpiTile label="Open POs" value={d.kpis.open_po_count} sub={fmtCompact(d.kpis.open_po_value)} />
        <KpiTile label="Material requests pending" value={pr.pending_material_requests} tone={pr.pending_material_requests ? 'warning' : 'good'} />
      </div>

      <div className={`${grid} lg:grid-cols-2`}>
        <ChartCard title="Lead funnel" subtitle="Leads by stage" table={{ columns: ['Stage', 'Leads'], rows: funnel.map((f) => [f.stage, f.count]) }}>
          {totalLeads ? <HBarChart data={funnel} labelKey="stage" valueKey="count" name="Leads" colorByRow={stageColor} /> : <NoData text="No leads yet" />}
        </ChartCard>
        <div className="space-y-2">
          <h3 className="font-display text-[15px] font-semibold text-[--ink]">Opportunities by stage</h3>
          {!p.opportunities_by_stage.length ? <EmptyState title="No opportunities yet" /> : (
            <Table>
              <Thead><tr><Th>Stage</Th><Th>Count</Th><Th>Value</Th></tr></Thead>
              <Tbody>{p.opportunities_by_stage.map((o) => <Tr key={o.stage}><Td className="capitalize">{humanize(o.stage)}</Td><Td>{o.count}</Td><Td>{fmtCompact(o.value)}</Td></Tr>)}</Tbody>
            </Table>
          )}
          {p.lost_reasons.length > 0 && (<>
            <h3 className="font-display text-[15px] font-semibold text-[--ink] pt-2">Why leads are lost</h3>
            <Table><Thead><tr><Th>Reason</Th><Th>Leads</Th></tr></Thead><Tbody>{p.lost_reasons.map((r, i) => <Tr key={i}><Td>{r.reason}</Td><Td>{r.c}</Td></Tr>)}</Tbody></Table>
          </>)}
        </div>
      </div>

      <div className={`${grid} lg:grid-cols-3`}>
        <ChartCard className="lg:col-span-2" title="Purchase spend trend" subtitle="Issued purchase orders by month"
          table={{ columns: ['Month', 'Spend', 'Orders'], rows: pr.monthly_spend.map((m) => [fmtMonth(m.month), fmtInr(m.spend), m.orders]) }}>
          <ColumnChart data={pr.monthly_spend} xKey="month" xFormat={fmtMonth} series={[{ key: 'spend', label: 'PO spend', color: SERIES[1] }]} />
        </ChartCard>
        <ChartCard title="Top vendors by spend" table={{ columns: ['Vendor', 'Spend', 'Orders'], rows: pr.top_vendors.map((v) => [v.name, fmtInr(n(v.spend)), v.orders]) }}>
          {pr.top_vendors.length ? <HBarChart data={pr.top_vendors.map((v) => ({ name: v.name, spend: n(v.spend) }))} labelKey="name" valueKey="spend" name="Spend" color={SERIES[0]} format={fmtCompact} /> : <NoData text="No issued POs" />}
        </ChartCard>
      </div>

      <div className="space-y-2">
        <h3 className="font-display text-[15px] font-semibold text-[--ink]">Purchase orders by status</h3>
        {!pr.by_status.length ? <EmptyState title="No purchase orders yet" /> : (
          <Table>
            <Thead><tr><Th>Status</Th><Th>Orders</Th><Th>Value</Th></tr></Thead>
            <Tbody>{pr.by_status.map((s) => <Tr key={s.status}><Td><StatusBadge status={s.status} /></Td><Td>{s.c}</Td><Td>{fmtCompact(n(s.v))}</Td></Tr>)}</Tbody>
          </Table>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- Risk & AI */

export function RiskTab({ d }: { d: ExecutiveOverview }) {
  const r = d.risk;
  const [resolve, { isLoading }] = useResolveAiAlertMutation();
  const alertSev = rec(r.alerts_by_severity, 'severity');
  const inc = rec(r.incidents_by_severity, 'severity');
  const ncr = rec(r.ncr_by_status, 'status');
  const critical = n(r.alerts_by_severity.critical);
  return (
    <div className="space-y-6">
      <div className={`${grid} grid-cols-2 lg:grid-cols-4`}>
        <KpiTile label="Critical alerts" value={critical} tone={critical ? 'critical' : 'good'} sub={`${r.alerts.length} active shown`} />
        <KpiTile label="Open safety incidents" value={r.open_incidents} tone={r.open_incidents ? 'warning' : 'good'} sub={`${r.incidents_30d} in last 30 days`} />
        <KpiTile label="Lost-time incidents" value={r.lost_time_incidents} tone={r.lost_time_incidents ? 'critical' : 'good'} />
        <KpiTile label="Open NCRs" value={Object.entries(r.ncr_by_status).filter(([s]) => !['closed', 'resolved'].includes(s)).reduce((a, [, v]) => a + v, 0)} />
      </div>

      <div className={`${grid} lg:grid-cols-3`}>
        <ChartCard title="Active alerts by severity" table={{ columns: ['Severity', 'Alerts'], rows: alertSev.map((a) => [String(a.severity), a.value]) }}>
          {alertSev.length ? <HBarChart data={alertSev} labelKey="severity" valueKey="value" name="Alerts" colorByRow={(x) => sevColor(x.severity)} /> : <NoData text="No active alerts" />}
        </ChartCard>
        <ChartCard title="Incidents by severity" table={{ columns: ['Severity', 'Incidents'], rows: inc.map((a) => [String(a.severity), a.value]) }}>
          {inc.length ? <HBarChart data={inc} labelKey="severity" valueKey="value" name="Incidents" colorByRow={(x) => sevColor(x.severity)} /> : <NoData text="No incidents" />}
        </ChartCard>
        <ChartCard title="NCRs by status" table={{ columns: ['Status', 'NCRs'], rows: ncr.map((a) => [humanize(String(a.status)), a.value]) }}>
          {ncr.length ? <HBarChart data={ncr} labelKey="status" valueKey="value" name="NCRs" color={SERIES[3]} /> : <NoData text="No NCRs" />}
        </ChartCard>
      </div>

      <div className={`${grid} lg:grid-cols-2`}>
        <div className="space-y-2">
          <h3 className="font-display text-[15px] font-semibold text-[--ink]">Alerts & early warnings</h3>
          {!r.alerts.length ? <EmptyState title="No active alerts" /> : (
            <ul className="space-y-2">
              {r.alerts.map((a) => (
                <li key={a.id} className="bg-white border border-[--line] rounded-lg p-3 flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge tone={a.severity === 'critical' ? 'rust' : a.severity === 'warning' ? 'amber' : 'navy'}>{a.severity}</Badge>
                      <span className="text-xs text-[--steel]">{humanize(a.alert_type)}{a.project ? ` · ${a.project}` : ''}</span>
                    </div>
                    <p className="text-sm mt-1">{a.message}</p>
                  </div>
                  <button disabled={isLoading} onClick={() => resolve(a.id)} className="text-xs text-[--steel] hover:text-[--ink] whitespace-nowrap">Resolve</button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="space-y-2">
          <h3 className="font-display text-[15px] font-semibold text-[--ink]">Recent safety incidents</h3>
          {!r.recent_incidents.length ? <EmptyState title="No incidents recorded" /> : (
            <Table>
              <Thead><tr><Th>No.</Th><Th>Project</Th><Th>Type</Th><Th>Severity</Th><Th>When</Th><Th>Status</Th></tr></Thead>
              <Tbody>{r.recent_incidents.map((i) => (
                <Tr key={i.id}><Td>{i.incident_no}</Td><Td>{i.project ?? '—'}</Td><Td className="capitalize">{humanize(i.type)}</Td>
                  <Td><Badge tone={sevColor(i.severity) === STATUS.critical ? 'rust' : sevColor(i.severity) === STATUS.warning ? 'amber' : 'navy'}>{i.severity}</Badge></Td>
                  <Td>{i.occurred_at?.slice(0, 10)}</Td><Td><StatusBadge status={i.status} /></Td></Tr>
              ))}</Tbody>
            </Table>
          )}
        </div>
      </div>
    </div>
  );
}
