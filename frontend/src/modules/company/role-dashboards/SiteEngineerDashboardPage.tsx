import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useGetSiteEngineerDashQuery } from './roleDashApi';
import { Badge, Button, EmptyState, ErrorState, LoadingState, PageHeader, Select, StatusBadge, Table, Tbody, Td, Th, Thead, Tr } from '../shared/components/ui';
import { ChartCard, ColumnChart, fmtDay, fmtNum, KpiTile, NoData } from '../shared/components/charts/charts';
import { humanize } from '../shared/utils/format';

const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

/** Site Engineer: "my day on site" — attendance, tasks, DPR, material requests, stock, labour. */
export function SiteEngineerDashboardPage() {
  const [projectId, setProjectId] = useState<number>();
  const { data, isLoading, isError } = useGetSiteEngineerDashQuery({ project_id: projectId });
  if (isLoading) return <div className="p-6"><LoadingState /></div>;
  if (isError || !data) return <div className="p-6"><ErrorState message="Could not load your site dashboard." /></div>;
  const d = data.data;
  const k = d.kpis;
  const a = d.attendance;

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <PageHeader
        title={`${greeting()}, ${d.user.name.split(' ')[0]}`}
        subtitle="Your day on site — attendance, tasks, daily report, materials and labour."
        action={d.projects.length > 0 && (
          <div className="w-72"><Select value={d.project?.id ?? ''} onChange={(e) => setProjectId(Number(e.target.value))}>{d.projects.map((p) => <option key={p.id} value={p.id}>{p.project_code} — {p.name}</option>)}</Select></div>
        )}
      />
      {!d.scoped && <div className="text-xs bg-[--amber-bg] text-[--amber-dark] rounded-lg px-3 py-2">You are not assigned to a project team yet, so all live projects are shown. Ask your project manager to add you to a team.</div>}

      {/* attendance strip */}
      <div className="bg-white border border-[--line] rounded-xl p-4 flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[220px]">
          <div className="text-[11px] font-mono uppercase text-[--steel]">Attendance today</div>
          {!a.linked ? <p className="text-sm text-[--rust]">Your login is not linked to an employee profile — ask HR.</p> : (
            <div className="mt-1 flex items-center gap-3 flex-wrap">
              {a.check_out_at ? <Badge tone="neutral">Day complete · out {a.check_out_at.slice(11, 16)}</Badge> : a.check_in_at ? <Badge tone="green">● On duty since {a.check_in_at.slice(11, 16)}</Badge> : <Badge tone="amber">Not checked in</Badge>}
              {a.is_late && <Badge tone="amber">late</Badge>}
              {a.in_geofence === false && <Badge tone="rust">outside site geofence</Badge>}
            </div>
          )}
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link to="/field"><Button>{a.check_in_at && !a.check_out_at ? 'Check out / location' : '📍 Check in'}</Button></Link>
          {d.project && <Link to={`/mobile/${d.project.id}`}><Button variant="secondary">{k?.dpr_submitted_today ? 'View / add DPR' : 'Submit today’s DPR'}</Button></Link>}
          <Link to="/procurement"><Button variant="secondary">Material request</Button></Link>
          {d.project && <Link to={`/projects/${d.project.id}/documents`}><Button variant="secondary">Drawings & docs</Button></Link>}
        </div>
      </div>

      {!k || !d.project ? <EmptyState title="No project to show" hint="You are not on any live project yet." /> : (<>
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
          <KpiTile label="My open tasks" value={k.my_open_tasks} tone={k.my_overdue_tasks ? 'warning' : 'neutral'} sub={k.my_overdue_tasks ? `${k.my_overdue_tasks} overdue` : 'on track'} />
          <KpiTile label="DPR today" value={k.dpr_submitted_today ? 'Submitted' : 'Pending'} tone={k.dpr_submitted_today ? 'good' : 'warning'} />
          <KpiTile label="Labour present" value={k.labour_present_today} sub="today on this site" />
          <KpiTile label="Open issues" value={k.open_issues} tone={k.open_issues ? 'warning' : 'good'} />
          <KpiTile label="Material requests" value={k.pending_material_requests} sub="mine, pending" />
          <KpiTile label="Low stock" value={k.low_stock_items} tone={k.low_stock_items ? 'critical' : 'good'} sub="at/below reorder level" />
          <KpiTile label="Site progress" value={k.progress_pct != null ? `${k.progress_pct}%` : '—'} />
          <KpiTile label="Open incidents" value={k.open_incidents} tone={k.open_incidents ? 'critical' : 'good'} />
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-2">
            <h3 className="font-display text-[15px] font-semibold">My tasks</h3>
            {!d.my_tasks?.length ? <EmptyState title="No open tasks assigned to you" /> : (
              <Table><Thead><tr><Th>Task</Th><Th>Due</Th><Th>Status</Th></tr></Thead>
                <Tbody>{d.my_tasks.map((t) => <Tr key={t.id}><Td>{t.title}</Td><Td className={t.overdue ? 'text-[--rust] font-medium' : ''}>{t.due_date?.slice(0, 10) ?? '—'}</Td><Td><StatusBadge status={t.overdue ? 'overdue' : t.status} /></Td></Tr>)}</Tbody></Table>
            )}
          </div>
          <ChartCard title="Labour on site" subtitle="Last 7 days" table={{ columns: ['Date', 'Present'], rows: (d.labour_trend ?? []).map((l) => [l.date, l.present]) }}>
            {d.labour_trend?.some((l) => l.present) ? <ColumnChart data={d.labour_trend} xKey="date" xFormat={fmtDay} format={fmtNum} series={[{ key: 'present', label: 'Present' }]} /> : <NoData text="No labour attendance recorded" />}
          </ChartCard>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <h3 className="font-display text-[15px] font-semibold">Material requests</h3>
            {!d.material_requests?.length ? <EmptyState title="No material requests yet" /> : (
              <Table><Thead><tr><Th>Material</Th><Th>Qty</Th><Th>Needed by</Th><Th>Status</Th></tr></Thead>
                <Tbody>{d.material_requests.map((r) => <Tr key={r.id}><Td>{r.name}</Td><Td>{Number(r.quantity)} {r.unit}</Td><Td>{r.required_by_date?.slice(0, 10) ?? '—'}</Td><Td><StatusBadge status={r.status} /></Td></Tr>)}</Tbody></Table>
            )}
          </div>
          <div className="space-y-2">
            <h3 className="font-display text-[15px] font-semibold">Low stock on site</h3>
            {!d.low_stock?.length ? <EmptyState title="Stock levels are fine" /> : (
              <Table><Thead><tr><Th>Material</Th><Th>On hand</Th><Th>Reorder at</Th></tr></Thead>
                <Tbody>{d.low_stock.map((s, i) => <Tr key={i}><Td>{s.name}</Td><Td className="text-[--rust] font-medium">{Number(s.quantity_on_hand)} {s.unit}</Td><Td>{Number(s.reorder_level)}</Td></Tr>)}</Tbody></Table>
            )}
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-2">
            <h3 className="font-display text-[15px] font-semibold">Open issues</h3>
            {!d.issues?.length ? <EmptyState title="No open issues" /> : <ul className="bg-white border border-[--line] rounded-lg divide-y divide-[--line]">{d.issues.map((i) => <li key={i.id} className="px-3 py-2 flex items-center justify-between gap-2 text-[13px]"><span className="truncate">{i.title}</span><Badge tone={i.severity === 'critical' || i.severity === 'high' ? 'rust' : 'amber'}>{i.severity}</Badge></li>)}</ul>}
          </div>
          <div className="space-y-2">
            <h3 className="font-display text-[15px] font-semibold">Upcoming milestones</h3>
            {!d.milestones?.length ? <EmptyState title="None pending" /> : <ul className="bg-white border border-[--line] rounded-lg divide-y divide-[--line]">{d.milestones.map((m) => <li key={m.id} className="px-3 py-2 flex justify-between gap-2 text-[13px]"><span className="truncate">{m.name}</span><span className={m.overdue ? 'text-[--rust] font-medium' : 'text-[--steel]'}>{m.target_date?.slice(0, 10)}</span></li>)}</ul>}
          </div>
          <div className="space-y-2">
            <h3 className="font-display text-[15px] font-semibold">Equipment working today</h3>
            {!d.equipment_today?.length ? <EmptyState title="No usage logged today" /> : <ul className="bg-white border border-[--line] rounded-lg divide-y divide-[--line]">{d.equipment_today.map((e, i) => <li key={i} className="px-3 py-2 text-[13px]"><div>{e.name} <span className="text-[--steel]">{e.code}</span></div><div className="text-xs text-[--steel]">{e.operator_name ?? 'no operator'}</div></li>)}</ul>}
          </div>
        </div>

        {d.recent_dprs && d.recent_dprs.length > 0 && (
          <div className="space-y-2">
            <h3 className="font-display text-[15px] font-semibold">Recent daily progress reports</h3>
            <Table><Thead><tr><Th>Date</Th><Th>Labour</Th><Th>Summary</Th><Th>Status</Th></tr></Thead>
              <Tbody>{d.recent_dprs.map((r) => <Tr key={r.id}><Td>{r.report_date.slice(0, 10)}</Td><Td>{r.labour_count ?? '—'}</Td><Td className="max-w-md truncate">{humanize(r.progress_summary)}</Td><Td><StatusBadge status={r.status} /></Td></Tr>)}</Tbody></Table>
          </div>
        )}
      </>)}
    </div>
  );
}
