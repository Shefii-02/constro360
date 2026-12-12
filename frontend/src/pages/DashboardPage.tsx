import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import type { RootState } from '../store';
import { useGetHomeDashboardQuery } from '../modules/company/executive-bi/api/executiveBiApi';
import { Badge, Card, EmptyState, ErrorState, LoadingState, PageHeader, StatusBadge, Table, Tbody, Td, Th, Thead, Tr } from '../modules/company/shared/components/ui';
import { ChartCard, ColumnChart, fmtCompact, fmtInr, HBarChart, KpiTile, NoData, SERIES, STATUS } from '../modules/company/shared/components/charts/charts';
import { humanize } from '../modules/company/shared/utils/format';

interface ModuleLink { to: string; label: string; blurb: string; moduleCode: string }

const MODULES: ModuleLink[] = [
  { to: '/leads', label: 'CRM — Leads', blurb: 'Track and qualify inbound leads', moduleCode: 'CRM' },
  { to: '/boqs', label: 'Estimation — BOQs', blurb: 'Build bills of quantities', moduleCode: 'ESTIMATION' },
  { to: '/projects', label: 'Projects', blurb: 'Run active site execution', moduleCode: 'PROJECT_EXECUTION' },
  { to: '/vendors', label: 'Vendors', blurb: 'Manage vendor relationships', moduleCode: 'VENDOR' },
  { to: '/procurement', label: 'Procurement', blurb: 'Requests, POs and receipts', moduleCode: 'PROCUREMENT' },
  { to: '/contractors', label: 'Contractors', blurb: 'Work orders and running bills', moduleCode: 'CONTRACTOR' },
  { to: '/finance', label: 'Finance', blurb: 'Invoices, expenses, cash flow', moduleCode: 'FINANCE' },
  { to: '/equipment', label: 'Equipment', blurb: 'Fleet and site machinery', moduleCode: 'EQUIPMENT' },
  { to: '/executive', label: 'Executive Dashboard', blurb: 'Company-wide BI rollup', moduleCode: 'EXECUTIVE_BI' },
];

const sevTone = (s: string) => (s === 'critical' ? 'rust' : s === 'warning' ? 'amber' : 'navy') as 'rust' | 'amber' | 'navy';
const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

export function DashboardPage() {
  const modules = useSelector((s: RootState) => s.featureAccess.modules);
  const { data, isLoading, isError } = useGetHomeDashboardQuery();
  const links = MODULES.filter((m) => modules[m.moduleCode] === true);

  if (isLoading) return <div className="p-6"><LoadingState /></div>;
  if (isError || !data) return <div className="p-6"><ErrorState message="Could not load your dashboard." /></div>;

  const d = data.data;
  const s = d.sections;
  const leadFunnel = s.crm ? ['new', 'contacted', 'qualified', 'proposal_sent', 'won', 'lost'].map((k) => ({ stage: humanize(k), key: k, count: s.crm!.leads_by_status[k] ?? 0 })) : [];
  const projStatus = s.projects ? Object.entries(s.projects.by_status).map(([status, count]) => ({ status, count })) : [];
  const equip = s.equipment ? Object.entries(s.equipment.by_status).map(([status, count]) => ({ status, count })) : [];
  const cashBars = s.finance ? [
    { label: 'This month', collected: s.finance.collected_this_month, spent: s.finance.spent_this_month },
  ] : [];

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <PageHeader
        title={`${greeting()}, ${d.user.name.split(' ')[0]}`}
        subtitle={d.unread_notifications ? `${d.unread_notifications} unread notification(s)` : 'Here is what needs your attention today.'}
      />

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
        {s.projects && <KpiTile label="Active projects" value={s.projects.active} sub={`${s.projects.planning} in planning`} />}
        {s.projects && <KpiTile label="Open issues" value={s.projects.open_issues} tone={s.projects.open_issues ? 'warning' : 'good'} />}
        {s.crm && <KpiTile label="My open leads" value={s.crm.my_leads} sub={`${s.crm.new_this_week} new this week`} />}
        {s.crm && <KpiTile label="Open pipeline" value={fmtCompact(s.crm.open_pipeline_value)} />}
        {s.finance && <KpiTile label="Collected this month" value={fmtCompact(s.finance.collected_this_month)} tone="good" />}
        {s.finance && <KpiTile label="Overdue invoices" value={s.finance.overdue_invoices} tone={s.finance.overdue_invoices ? 'critical' : 'good'} sub={`${s.finance.pending_expenses} expenses to approve`} />}
        {s.procurement && <KpiTile label="Requests / requisitions" value={`${s.procurement.pending_requests} / ${s.procurement.requisitions_awaiting}`} sub="awaiting action" tone={s.procurement.pending_requests ? 'warning' : 'good'} />}
        {s.procurement && <KpiTile label="Open POs" value={s.procurement.open_pos} sub={fmtCompact(s.procurement.open_po_value)} />}
        {s.labour && <KpiTile label="Labour present today" value={`${s.labour.present_today} / ${s.labour.headcount}`} />}
        {s.safety && <KpiTile label="Open incidents" value={s.safety.open_incidents} sub={`${s.safety.incidents_30d} in 30 days`} tone={s.safety.open_incidents ? 'warning' : 'good'} />}
        {s.quality && <KpiTile label="Open NCRs" value={s.quality.open_ncrs} tone={s.quality.open_ncrs ? 'warning' : 'good'} />}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {s.crm && (
          <ChartCard title="Lead pipeline" subtitle="Leads by stage" table={{ columns: ['Stage', 'Leads'], rows: leadFunnel.map((l) => [l.stage, l.count]) }}>
            {leadFunnel.some((l) => l.count) ? <HBarChart data={leadFunnel} labelKey="stage" valueKey="count" name="Leads" colorByRow={(r) => (r.key === 'won' ? STATUS.good : r.key === 'lost' ? STATUS.critical : SERIES[0])} /> : <NoData text="No leads yet" />}
          </ChartCard>
        )}
        {s.projects && (
          <ChartCard title="Projects by status" table={{ columns: ['Status', 'Projects'], rows: projStatus.map((p) => [humanize(p.status), p.count]) }}>
            {projStatus.length ? <HBarChart data={projStatus} labelKey="status" valueKey="count" name="Projects" color={SERIES[2]} /> : <NoData />}
          </ChartCard>
        )}
        {s.finance && (
          <ChartCard title="Cash this month" legend={[{ label: 'Collected', color: SERIES[0] }, { label: 'Spent', color: SERIES[1] }]}
            table={{ columns: ['', 'Collected', 'Spent'], rows: cashBars.map((c) => [c.label, fmtInr(c.collected), fmtInr(c.spent)]) }}>
            <ColumnChart data={cashBars} xKey="label" series={[{ key: 'collected', label: 'Collected' }, { key: 'spent', label: 'Spent' }]} />
          </ChartCard>
        )}
        {s.equipment && equip.length > 0 && (
          <ChartCard title="Equipment status" table={{ columns: ['Status', 'Assets'], rows: equip.map((e) => [humanize(e.status), e.count]) }}>
            <HBarChart data={equip} labelKey="status" valueKey="count" name="Assets" color={SERIES[3]} />
          </ChartCard>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {s.projects && (
          <div className="space-y-2">
            <h3 className="font-display text-[15px] font-semibold">My open tasks</h3>
            {!s.projects.my_tasks.length ? <EmptyState title="No open tasks assigned to you" /> : (
              <Table>
                <Thead><tr><Th>Task</Th><Th>Project</Th><Th>Due</Th><Th>Status</Th></tr></Thead>
                <Tbody>{s.projects.my_tasks.map((t) => (
                  <Tr key={t.id}><Td>{t.title}</Td><Td>{t.project ?? '—'}</Td><Td className={t.overdue ? 'text-[--rust] font-medium' : ''}>{t.due_date?.slice(0, 10) ?? '—'}</Td><Td><StatusBadge status={t.status} /></Td></Tr>
                ))}</Tbody>
              </Table>
            )}
          </div>
        )}
        {s.projects && (
          <div className="space-y-2">
            <h3 className="font-display text-[15px] font-semibold">Upcoming milestones</h3>
            {!s.projects.milestones.length ? <EmptyState title="No pending milestones" /> : (
              <Table>
                <Thead><tr><Th>Milestone</Th><Th>Project</Th><Th>Target</Th><Th>Status</Th></tr></Thead>
                <Tbody>{s.projects.milestones.map((m) => (
                  <Tr key={m.id}><Td>{m.name}</Td><Td>{m.project ?? '—'}</Td><Td className={m.overdue ? 'text-[--rust] font-medium' : ''}>{m.target_date?.slice(0, 10) ?? '—'}</Td><Td><StatusBadge status={m.overdue ? 'overdue' : m.status} /></Td></Tr>
                ))}</Tbody>
              </Table>
            )}
          </div>
        )}
        {s.projects && s.projects.recent_dpr.length > 0 && (
          <div className="space-y-2">
            <h3 className="font-display text-[15px] font-semibold">Latest daily progress reports</h3>
            <Table>
              <Thead><tr><Th>Date</Th><Th>Project</Th><Th>Labour</Th><Th>Summary</Th><Th>Status</Th></tr></Thead>
              <Tbody>{s.projects.recent_dpr.map((r) => (
                <Tr key={r.id}><Td>{r.report_date.slice(0, 10)}</Td><Td>{r.project ?? '—'}</Td><Td>{r.labour_count ?? '—'}</Td><Td className="max-w-[220px] truncate">{r.progress_summary ?? '—'}</Td><Td><StatusBadge status={r.status} /></Td></Tr>
              ))}</Tbody>
            </Table>
          </div>
        )}
        {s.finance && s.finance.recent_invoices.length > 0 && (
          <div className="space-y-2">
            <h3 className="font-display text-[15px] font-semibold">Recent invoices</h3>
            <Table>
              <Thead><tr><Th>Invoice</Th><Th>Amount</Th><Th>Due</Th><Th>Status</Th></tr></Thead>
              <Tbody>{s.finance.recent_invoices.map((i) => (
                <Tr key={i.id}><Td>{i.invoice_number}</Td><Td>{fmtInr(Number(i.amount))}</Td><Td>{i.due_date?.slice(0, 10) ?? '—'}</Td><Td><StatusBadge status={i.status} /></Td></Tr>
              ))}</Tbody>
            </Table>
          </div>
        )}
      </div>

      {d.alerts && d.alerts.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-display text-[15px] font-semibold">Active alerts</h3>
          <ul className="space-y-2">
            {d.alerts.map((a) => (
              <li key={a.id} className="bg-white border border-[--line] rounded-lg p-3 flex items-center gap-3">
                <Badge tone={sevTone(a.severity)}>{a.severity}</Badge>
                <span className="text-sm">{a.message}</span>
                {a.project && <span className="text-xs text-[--steel] ml-auto whitespace-nowrap">{a.project}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <h3 className="font-display text-[15px] font-semibold mb-3">Quick access</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
          {links.map((m) => (
            <Link key={m.to} to={m.to}>
              <Card className="h-full border border-[--line] hover:shadow-md transition-shadow">
                <div className="font-semibold text-sm">{m.label}</div>
                <p className="mt-1 text-xs text-[--steel]">{m.blurb}</p>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
