import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useGetProjectManagerDashQuery } from './roleDashApi';
import { useApproveExpenseMutation, useRejectExpenseMutation } from '../finance/api/financeApi';
import { useUpdateMaterialRequestStatusMutation } from '../procurement/api/procurementApi';
import { useApproveRunningBillMutation, useRejectRunningBillMutation } from '../contractor/api/contractorApi';
import { useDecideLeaveMutation } from '../hr/api/hrApi';
import { Badge, Button, EmptyState, ErrorState, LoadingState, PageHeader, Select, StatusBadge, Table, Tbody, Td, Th, Thead, Tr } from '../shared/components/ui';
import { ChartCard, ColumnChart, fmtCompact, fmtDay, HBarChart, KpiTile, NoData, SERIES, STATUS } from '../shared/components/charts/charts';
import { Bar, runWithToast } from '../finance/components/shared';
import { formatMoney, humanize } from '../shared/utils/format';
import { Tabs } from '../clients/components/Tabs';

const tone = { good: 'green', warning: 'amber', critical: 'rust' } as const;
const icon = { good: '✓', warning: '!', critical: '✕' } as const;
const sev = (k: unknown) => (['critical', 'high', 'major'].includes(String(k)) ? STATUS.critical : ['warning', 'medium', 'moderate'].includes(String(k)) ? STATUS.warning : SERIES[0]);

/** Project Manager: portfolio health, approvals queue, team on site, DPR compliance, delays and spend. */
export function ProjectManagerDashboardPage() {
  const [projectId, setProjectId] = useState<number>();
  const { data, isLoading, isError } = useGetProjectManagerDashQuery({ project_id: projectId });
  const [approveExp] = useApproveExpenseMutation();
  const [rejectExp] = useRejectExpenseMutation();
  const [mrStatus] = useUpdateMaterialRequestStatusMutation();
  const [approveBill] = useApproveRunningBillMutation();
  const [rejectBill] = useRejectRunningBillMutation();
  const [decideLeave] = useDecideLeaveMutation();

  if (isLoading) return <div className="p-6"><LoadingState /></div>;
  if (isError || !data) return <div className="p-6"><ErrorState message="Could not load the project manager dashboard." /></div>;
  const d = data.data;
  const k = d.kpis;
  const ap = d.approvals;
  const util = k.budget > 0 ? Math.round((k.spent / k.budget) * 100) : null;
  const sevRows = Object.entries(d.issues_by_severity).map(([severity, count]) => ({ severity, count }));
  const cats = d.spend_by_category.map((c) => ({ category: humanize(c.category), total: Number(c.total) }));
  const approvalsCount = ap.expenses.length + ap.material_requests.length + ap.running_bills.length + ap.leave.length;

  const Approve = ({ onYes, onNo }: { onYes: () => void; onNo?: () => void }) => (
    <span className="space-x-3 whitespace-nowrap text-xs"><button className="text-[--green] font-medium" onClick={onYes}>Approve</button>{onNo && <button className="text-[--rust] font-medium" onClick={onNo}>Reject</button>}</span>
  );

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <PageHeader
        title="Project Manager Dashboard"
        subtitle={d.is_admin ? 'All projects (admin view)' : `Projects you manage · ${d.user.name}`}
        action={<div className="flex items-center gap-2"><div className="w-72"><Select value={projectId ?? ''} onChange={(e) => setProjectId(e.target.value ? Number(e.target.value) : undefined)}><option value="">All my projects</option>{d.projects.map((p) => <option key={p.id} value={p.id}>{p.project_code} — {p.name}</option>)}</Select></div><Link to="/hr"><Button variant="secondary">Live staff map</Button></Link></div>}
      />
      {!d.projects.length && <EmptyState title="No projects assigned" hint="Set yourself as project manager on a project, or ask an admin." />}

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
        <KpiTile label="Projects" value={k.projects} />
        <KpiTile label="Staff on site now" value={k.staff_on_site} tone="good" />
        <KpiTile label="Waiting for me" value={k.pending_approvals} tone={k.pending_approvals ? 'warning' : 'good'} sub="approvals" />
        <KpiTile label="DPRs missing today" value={k.dprs_missing_today} tone={k.dprs_missing_today ? 'warning' : 'good'} />
        <KpiTile label="Delay days" value={k.delay_days} tone={k.delay_days ? 'warning' : 'good'} />
        <KpiTile label="Overdue tasks" value={k.overdue_tasks} tone={k.overdue_tasks ? 'critical' : 'good'} sub={`${k.open_issues} open issues`} />
        <KpiTile label="Budget used" value={util !== null ? `${util}%` : '—'} tone={util !== null && util > 100 ? 'critical' : util !== null && util > 90 ? 'warning' : 'neutral'} sub={`${fmtCompact(k.spent)} of ${k.budget ? fmtCompact(k.budget) : 'no budget'}`} />
        <KpiTile label="Safety / quality" value={`${k.open_incidents} / ${k.open_ncrs}`} tone={k.open_incidents ? 'critical' : 'neutral'} sub="open incidents / NCRs" />
      </div>

      <div className="space-y-2">
        <h3 className="font-display text-[15px] font-semibold">Project portfolio</h3>
        {!d.portfolio.length ? <EmptyState title="No projects" /> : (
          <Table>
            <Thead><tr><Th>Project</Th><Th>Status</Th><Th>Progress</Th><Th>Budget used</Th><Th>Delay</Th><Th>Overdue</Th><Th>Issues</Th><Th>On site</Th><Th>DPR</Th><Th>Health</Th></tr></Thead>
            <Tbody>{d.portfolio.map((p) => (
              <Tr key={p.id}>
                <Td><button className="font-medium text-[--navy] hover:underline text-left" onClick={() => setProjectId(p.id)}>{p.name}</button><span className="block text-xs text-[--steel]">{p.project_code}{p.end_date ? ` · due ${p.end_date.slice(0, 10)}` : ''}</span></Td>
                <Td><StatusBadge status={p.status} /></Td>
                <Td className="min-w-[110px]">{p.progress_pct !== null ? <><span className="text-xs">{p.progress_pct}%</span><Bar value={p.progress_pct} max={100} tone="green" /></> : '—'}</Td>
                <Td className="min-w-[120px]">{p.budget ? <><span className="text-xs">{fmtCompact(p.spent)} / {fmtCompact(p.budget)}</span><Bar value={p.spent} max={p.budget} tone={p.spent > p.budget ? 'rust' : 'navy'} /></> : <span className="text-xs">{fmtCompact(p.spent)}</span>}</Td>
                <Td className={p.delay_days ? 'text-[--rust] font-medium' : ''}>{p.delay_days} d</Td><Td className={p.overdue_tasks ? 'text-[--rust] font-medium' : ''}>{p.overdue_tasks}</Td><Td>{p.open_issues}</Td><Td>{p.staff_on_site}</Td>
                <Td>{p.dpr_today ? <Badge tone="green">in</Badge> : <Badge tone="amber">missing</Badge>}</Td>
                <Td><Badge tone={tone[p.health]}>{icon[p.health]} {p.health}</Badge></Td>
              </Tr>
            ))}</Tbody>
          </Table>
        )}
      </div>

      <Tabs defaultKey="approvals" tabs={[
        { key: 'approvals', label: 'Approvals', badge: approvalsCount + ap.requisitions, content: (
          <div className="grid lg:grid-cols-2 gap-5">
            <div className="space-y-2"><h4 className="text-[13.5px] font-semibold">Site expenses ({ap.expenses.length})</h4>
              {!ap.expenses.length ? <EmptyState title="Nothing to approve" /> : <Table><Thead><tr><Th>Project</Th><Th>Category</Th><Th>Amount</Th><Th /></tr></Thead><Tbody>{ap.expenses.map((e) => <Tr key={e.id}><Td>{e.project}<span className="block text-xs text-[--steel] truncate max-w-[160px]">{e.description}</span></Td><Td className="capitalize">{humanize(e.category)}</Td><Td>{formatMoney(Number(e.amount))}</Td><Td><Approve onYes={() => runWithToast(() => approveExp(e.id).unwrap(), 'Expense approved')} onNo={() => runWithToast(() => rejectExp({ id: e.id }).unwrap(), 'Expense rejected')} /></Td></Tr>)}</Tbody></Table>}</div>
            <div className="space-y-2"><h4 className="text-[13.5px] font-semibold">Material requests ({ap.material_requests.length})</h4>
              {!ap.material_requests.length ? <EmptyState title="Nothing to approve" /> : <Table><Thead><tr><Th>Project</Th><Th>Material</Th><Th>Qty</Th><Th /></tr></Thead><Tbody>{ap.material_requests.map((m) => <Tr key={m.id}><Td>{m.project}</Td><Td>{m.name}</Td><Td>{Number(m.quantity)} {m.unit}</Td><Td><Approve onYes={() => runWithToast(() => mrStatus({ id: m.id, status: 'approved' }).unwrap(), 'Request approved')} onNo={() => runWithToast(() => mrStatus({ id: m.id, status: 'rejected' }).unwrap(), 'Request rejected')} /></Td></Tr>)}</Tbody></Table>}
              {ap.requisitions > 0 && <p className="text-xs text-[--steel]">{ap.requisitions} requisition(s) await approval in <Link className="text-[--navy]" to="/procurement">Procurement</Link>.</p>}</div>
            <div className="space-y-2"><h4 className="text-[13.5px] font-semibold">Contractor running bills ({ap.running_bills.length})</h4>
              {!ap.running_bills.length ? <EmptyState title="Nothing to approve" /> : <Table><Thead><tr><Th>Contractor</Th><Th>Bill</Th><Th>Claimed</Th><Th /></tr></Thead><Tbody>{ap.running_bills.map((b) => <Tr key={b.id}><Td>{b.contractor}<span className="block text-xs text-[--steel]">{b.project}</span></Td><Td>{b.bill_number}</Td><Td>{formatMoney(Number(b.amount_claimed))}</Td><Td><Approve onYes={() => runWithToast(() => approveBill({ id: b.id }).unwrap(), 'Bill approved')} onNo={() => runWithToast(() => rejectBill(b.id).unwrap(), 'Bill rejected')} /></Td></Tr>)}</Tbody></Table>}</div>
            <div className="space-y-2"><h4 className="text-[13.5px] font-semibold">Team leave requests ({ap.leave.length})</h4>
              {!ap.leave.length ? <EmptyState title="No pending leave" /> : <Table><Thead><tr><Th>Employee</Th><Th>Type</Th><Th>Dates</Th><Th /></tr></Thead><Tbody>{ap.leave.map((l) => <Tr key={l.id}><Td>{l.employee}</Td><Td>{l.leave_type}</Td><Td>{l.from_date.slice(5, 10)} → {l.to_date.slice(5, 10)} ({Number(l.days)} d)</Td><Td><Approve onYes={() => runWithToast(() => decideLeave({ id: l.id, decision: 'approved' }).unwrap(), 'Leave approved')} onNo={() => runWithToast(() => decideLeave({ id: l.id, decision: 'rejected' }).unwrap(), 'Leave rejected')} /></Td></Tr>)}</Tbody></Table>}</div>
          </div>
        ) },
        { key: 'team', label: 'Team on site today', badge: d.team_today.length, content: !d.team_today.length ? <EmptyState title="Nobody has checked in to your sites today" /> : (
          <Table><Thead><tr><Th>Name</Th><Th>Site</Th><Th>In</Th><Th>Out</Th><Th>Location</Th></tr></Thead>
            <Tbody>{d.team_today.map((t) => <Tr key={t.id}><Td>{t.name}</Td><Td>{t.project ?? '—'}</Td><Td>{t.check_in_at?.slice(11, 16)}{t.is_late ? ' ⏰' : ''}</Td><Td>{t.check_out_at?.slice(11, 16) ?? <span className="text-[--green] text-xs">on duty</span>}</Td><Td>{t.check_in_in_geofence === false ? <span className="text-[--rust]">⚠ outside site</span> : t.check_in_in_geofence ? <span className="text-[--green]">✓ at site</span> : '—'}</Td></Tr>)}</Tbody></Table>
        ) },
        { key: 'schedule', label: 'Milestones & delays', content: (
          <div className="grid lg:grid-cols-2 gap-5">
            <div className="space-y-2"><h4 className="text-[13.5px] font-semibold">Upcoming & overdue milestones</h4>
              {!d.milestones.length ? <EmptyState title="None pending" /> : <Table><Thead><tr><Th>Milestone</Th><Th>Project</Th><Th>Target</Th><Th>Status</Th></tr></Thead><Tbody>{d.milestones.map((m) => <Tr key={m.id}><Td>{m.name}</Td><Td>{m.project}</Td><Td className={m.overdue ? 'text-[--rust] font-medium' : ''}>{m.target_date?.slice(0, 10)}</Td><Td><StatusBadge status={m.overdue ? 'overdue' : m.status} /></Td></Tr>)}</Tbody></Table>}</div>
            <div className="space-y-2"><h4 className="text-[13.5px] font-semibold">Delay reasons</h4>
              {!d.delay_reasons.length ? <EmptyState title="No delays logged" /> : <Table><Thead><tr><Th>Reason</Th><Th>Days lost</Th></tr></Thead><Tbody>{d.delay_reasons.map((r, i) => <Tr key={i}><Td>{r.reason || '—'}</Td><Td>{Number(r.days)}</Td></Tr>)}</Tbody></Table>}</div>
          </div>
        ) },
      ]} />

      <div className="grid gap-4 lg:grid-cols-4">
        <ChartCard title="DPR compliance" subtitle="Projects that filed a DPR, last 7 days" table={{ columns: ['Date', 'Projects'], rows: d.dpr_week.map((x) => [x.date, x.submitted]) }}>
          <ColumnChart data={d.dpr_week} xKey="date" xFormat={fmtDay} format={(n) => String(n)} series={[{ key: 'submitted', label: 'DPRs filed' }]} height={200} />
        </ChartCard>
        <ChartCard title="Spend by category" table={{ columns: ['Category', 'Amount'], rows: cats.map((c) => [c.category, formatMoney(c.total)]) }}>
          {cats.length ? <HBarChart data={cats} labelKey="category" valueKey="total" name="Spend" color={SERIES[1]} format={fmtCompact} /> : <NoData />}
        </ChartCard>
        <ChartCard title="Open issues by severity" table={{ columns: ['Severity', 'Issues'], rows: sevRows.map((s) => [s.severity, s.count]) }}>
          {sevRows.length ? <HBarChart data={sevRows} labelKey="severity" valueKey="count" name="Issues" colorByRow={(r) => sev(r.severity)} /> : <NoData text="No open issues" />}
        </ChartCard>
        <ChartCard title="Overdue tasks by person" table={{ columns: ['Assignee', 'Tasks'], rows: d.overdue_by_assignee.map((s) => [s.name, s.value]) }}>
          {d.overdue_by_assignee.length ? <HBarChart data={d.overdue_by_assignee} labelKey="name" valueKey="value" name="Overdue" color={STATUS.critical} /> : <NoData text="Nothing overdue" />}
        </ChartCard>
      </div>
    </div>
  );
}
