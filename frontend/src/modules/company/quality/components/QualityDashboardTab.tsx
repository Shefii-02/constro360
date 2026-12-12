import { useState } from 'react';
import { useGetQualityDashboardQuery } from '../api/qualityApi';
import { ChartCard, ColumnChart, fmtMonth, HBarChart, KpiTile, NoData, SERIES, STATUS, TrendChart } from '../../shared/components/charts/charts';
import { Badge, EmptyState, ErrorState, LoadingState, Select, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import { Bar } from '../../finance/components/shared';
import { humanize } from '../../shared/utils/format';

const sevColor = (k: unknown) => ({ critical: STATUS.critical, major: STATUS.warning, minor: SERIES[0] }[String(k)] ?? STATUS.neutral);
const sevTone = { critical: 'rust', major: 'amber', minor: 'navy' } as const;

export function QualityDashboardTab({ projectId }: { projectId?: number }) {
  const [months, setMonths] = useState(6);
  const { data, isLoading, isError } = useGetQualityDashboardQuery({ project_id: projectId, months });
  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState message="Could not load the quality dashboard." />;
  const d = data.data;
  const k = d.kpis;
  const sev = Object.entries(d.ncr_by_severity).map(([severity, count]) => ({ severity, count }));
  const cat = Object.entries(d.ncr_by_category).map(([category, count]) => ({ category: humanize(category), count }));
  const aging = [{ b: '0–7 d', v: d.ncr_aging.d0_7 }, { b: '8–14 d', v: d.ncr_aging.d8_14 }, { b: '15–30 d', v: d.ncr_aging.d15_30 }, { b: '30+ d', v: d.ncr_aging.d30_plus }];
  const agingColor = (r: Record<string, unknown>) => ({ '0–7 d': STATUS.good, '8–14 d': SERIES[3], '15–30 d': STATUS.warning, '30+ d': STATUS.critical }[String(r.b)] ?? STATUS.neutral);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2"><Select value={months} onChange={(e) => setMonths(Number(e.target.value))}><option value={3}>Last 3 months</option><option value={6}>Last 6 months</option><option value={12}>Last 12 months</option></Select></div>

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
        <KpiTile label="Inspections" value={k.inspections} sub={`${k.scheduled} scheduled${k.overdue_inspections ? ` · ${k.overdue_inspections} overdue` : ''}`} tone={k.overdue_inspections ? 'warning' : 'neutral'} />
        <KpiTile label="First-time pass rate" value={k.pass_rate !== null ? `${k.pass_rate}%` : '—'} tone={k.pass_rate !== null && k.pass_rate < 70 ? 'critical' : k.pass_rate !== null && k.pass_rate < 90 ? 'warning' : 'good'} sub={k.avg_score !== null ? `avg score ${k.avg_score}%` : undefined} />
        <KpiTile label="Open NCRs" value={k.open_ncrs} tone={k.open_ncrs ? 'warning' : 'good'} sub={`${k.pending_verification} awaiting verification`} />
        <KpiTile label="Critical open" value={k.critical_open} tone={k.critical_open ? 'critical' : 'good'} />
        <KpiTile label="Overdue NCRs" value={k.overdue_ncrs} tone={k.overdue_ncrs ? 'critical' : 'good'} sub={`${k.overdue_actions} overdue action(s)`} />
        <KpiTile label="Avg days to close" value={k.avg_days_to_close ?? '—'} sub="last 90 days" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard className="lg:col-span-2" title="Inspection results by month" legend={[{ label: 'Pass', color: STATUS.good }, { label: 'Conditional', color: STATUS.warning }, { label: 'Fail', color: STATUS.critical }]}
          table={{ columns: ['Month', 'Pass', 'Conditional', 'Fail'], rows: d.trend.map((t) => [fmtMonth(t.month), t.passed, t.conditional, t.failed]) }}>
          <ColumnChart data={d.trend} xKey="month" xFormat={fmtMonth} stacked format={(n) => String(n)} series={[{ key: 'passed', label: 'Pass', color: STATUS.good }, { key: 'conditional', label: 'Conditional', color: STATUS.warning }, { key: 'failed', label: 'Fail', color: STATUS.critical }]} />
        </ChartCard>
        <ChartCard title="Open NCRs by severity" table={{ columns: ['Severity', 'Open'], rows: sev.map((s) => [s.severity, s.count]) }}>
          {sev.length ? <HBarChart data={sev} labelKey="severity" valueKey="count" name="Open NCRs" colorByRow={(r) => sevColor(r.severity)} /> : <NoData text="No open NCRs" />}
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard title="NCRs raised vs closed" legend={[{ label: 'Raised', color: SERIES[1] }, { label: 'Closed', color: SERIES[2] }]} table={{ columns: ['Month', 'Raised', 'Closed'], rows: d.trend.map((t) => [fmtMonth(t.month), t.ncr_raised, t.ncr_closed]) }}>
          <TrendChart data={d.trend} xKey="month" format={(n) => String(Math.round(n))} series={[{ key: 'ncr_raised', label: 'Raised', color: SERIES[1] }, { key: 'ncr_closed', label: 'Closed', color: SERIES[2] }]} height={220} />
        </ChartCard>
        <ChartCard title="Open NCR aging" table={{ columns: ['Age', 'NCRs'], rows: aging.map((a) => [a.b, a.v]) }}>
          {aging.some((a) => a.v) ? <ColumnChart data={aging} xKey="b" series={[{ key: 'v', label: 'NCRs' }]} colorByRow={agingColor} format={(n) => String(n)} height={220} /> : <NoData text="No open NCRs" height={220} />}
        </ChartCard>
        <ChartCard title="Open NCRs by category" table={{ columns: ['Category', 'Open'], rows: cat.map((c) => [c.category, c.count]) }}>
          {cat.length ? <HBarChart data={cat} labelKey="category" valueKey="count" name="Open" color={SERIES[3]} /> : <NoData text="No open NCRs" />}
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Most-failed checklist items" subtitle="Where defects keep recurring" table={{ columns: ['Item', 'Failures'], rows: d.top_failing_items.map((t) => [t.item_text, t.c]) }}>
          {d.top_failing_items.length ? <HBarChart data={d.top_failing_items.map((t) => ({ item: t.item_text, count: t.c }))} labelKey="item" valueKey="count" name="Failures" color={STATUS.critical} /> : <NoData text="No failed items" />}
        </ChartCard>
        <div className="space-y-2">
          <h3 className="font-display text-[15px] font-semibold">Needs attention</h3>
          {!d.recent_ncrs.length ? <EmptyState title="No open NCRs 🎉" /> : (
            <Table><Thead><tr><Th>NCR</Th><Th>Severity</Th><Th>Status</Th><Th>Due</Th></tr></Thead>
              <Tbody>{d.recent_ncrs.map((n) => <Tr key={n.id}><Td>{n.ncr_no}<span className="block text-xs text-[--steel] truncate max-w-[220px]">{n.title}</span></Td><Td><Badge tone={sevTone[n.severity]}>{n.severity}</Badge></Td><Td className="capitalize">{humanize(n.status)}</Td>
                <Td className={n.due_date && n.due_date.slice(0, 10) < new Date().toISOString().slice(0, 10) ? 'text-[--rust] font-medium' : ''}>{n.due_date?.slice(0, 10) ?? '—'}</Td></Tr>)}</Tbody></Table>
          )}
        </div>
      </div>

      {!projectId && d.by_project.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-display text-[15px] font-semibold">By project</h3>
          <Table><Thead><tr><Th>Project</Th><Th>Inspections</Th><Th>Pass rate</Th><Th>Avg score</Th><Th>Open NCRs</Th><Th>Critical</Th></tr></Thead>
            <Tbody>{d.by_project.map((p) => (
              <Tr key={p.id}><Td>{p.name}<span className="block text-xs text-[--steel]">{p.code}</span></Td><Td>{p.inspections}</Td>
                <Td className="min-w-[120px]">{p.pass_rate !== null ? <><span className="text-xs">{p.pass_rate}%</span><Bar value={p.pass_rate} max={100} tone={p.pass_rate < 70 ? 'rust' : p.pass_rate < 90 ? 'amber' : 'green'} /></> : '—'}</Td>
                <Td>{p.avg_score ?? '—'}</Td><Td>{p.open_ncrs}</Td><Td className={p.critical_open ? 'text-[--rust] font-medium' : ''}>{p.critical_open}</Td></Tr>
            ))}</Tbody></Table>
        </div>
      )}
    </div>
  );
}
