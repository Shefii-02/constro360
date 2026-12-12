import { useState } from 'react';
import { useGetBranchTrendQuery, useGetGroupDashboardQuery } from '../api/branchApi';
import { ChartCard, ColumnChart, fmtCompact, fmtMonth, HBarChart, KpiTile, NoData, SERIES, STATUS, TrendChart } from '../../shared/components/charts/charts';
import { Badge, EmptyState, ErrorState, Input, LoadingState, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import { Bar } from '../../finance/components/shared';
import { formatMoney, today } from '../../shared/utils/format';

import { isoDate } from '../../shared/utils/format';
const pct = (v: number | null) => (v === null ? '—' : `${v}%`);

export function useRange() {
  const d = new Date(); d.setMonth(d.getMonth() - 11); d.setDate(1);
  const [from, setFrom] = useState(isoDate(d));
  const [to, setTo] = useState(today());
  return { from, to, setFrom, setTo };
}
export function RangePicker({ r }: { r: ReturnType<typeof useRange> }) {
  return (
    <div className="flex flex-wrap items-end gap-2 print:hidden">
      <label className="text-xs text-[--steel]">From<Input type="date" value={r.from} max={r.to} onChange={(e) => r.setFrom(e.target.value)} /></label>
      <label className="text-xs text-[--steel]">To<Input type="date" value={r.to} min={r.from} max={today()} onChange={(e) => r.setTo(e.target.value)} /></label>
      {[['This year', () => { r.setFrom(`${new Date().getFullYear()}-01-01`); r.setTo(today()); }], ['Last 12 months', () => { const d = new Date(); d.setMonth(d.getMonth() - 11); d.setDate(1); r.setFrom(isoDate(d)); r.setTo(today()); }], ['Last 3 months', () => { const d = new Date(); d.setMonth(d.getMonth() - 2); d.setDate(1); r.setFrom(isoDate(d)); r.setTo(today()); }]].map(([l, fn]) => (
        <button key={l as string} onClick={fn as () => void} className="text-xs border border-[--line] rounded-lg px-3 py-2 hover:bg-[--paper]">{l as string}</button>
      ))}
    </div>
  );
}

export function OverviewTab() {
  const r = useRange();
  const { data, isLoading, isError } = useGetGroupDashboardQuery({ from: r.from, to: r.to });
  const trend = useGetBranchTrendQuery({ months: 12 });
  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState message="Group reports are available to Super Admin, CEO and HR Manager." />;
  const d = data.data; const t = d.totals;
  const live = d.branches.filter((b) => b.invoiced || b.expenses || b.active_projects || b.headcount);
  const rev = [...live].sort((a, b) => b.invoiced - a.invoiced).map((b) => ({ name: b.name, value: b.invoiced }));
  const profit = [...live].sort((a, b) => b.profit - a.profit).map((b) => ({ name: b.name, value: b.profit }));
  const margin = live.filter((b) => b.margin_pct !== null).sort((a, b) => (b.margin_pct ?? 0) - (a.margin_pct ?? 0)).map((b) => ({ name: b.name, value: b.margin_pct as number }));
  const tr = trend.data?.data;
  const series = tr?.branches.slice(0, 4) ?? [];
  const merged = tr?.group.map((g, i) => ({ month: g.month, group: g.revenue, ...Object.fromEntries(series.map((s) => [`b${s.id}`, s.monthly[i]?.revenue ?? 0])) })) ?? [];

  return (
    <div className="space-y-6">
      <RangePicker r={r} />
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
        <KpiTile label="Group revenue" value={fmtCompact(t.invoiced)} sub={`${pct(t.collection_pct)} collected`} /><KpiTile label="Expenses" value={fmtCompact(t.expenses)} tone="warning" />
        <KpiTile label="Profit" value={fmtCompact(t.profit)} tone={t.profit >= 0 ? 'good' : 'critical'} sub={`margin ${pct(t.margin_pct)}`} /><KpiTile label="Receivables" value={fmtCompact(t.receivables)} />
        <KpiTile label="Active projects" value={t.active_projects} /><KpiTile label="Headcount" value={t.headcount} sub={t.revenue_per_head ? `${fmtCompact(t.revenue_per_head)} / head` : undefined} />
        <KpiTile label="Open NCRs" value={t.open_ncrs} tone={t.open_ncrs ? 'warning' : 'good'} sub={`${t.open_incidents} open incidents`} /><KpiTile label="Sales pipeline" value={fmtCompact(t.pipeline)} sub={`win rate ${pct(t.win_rate_pct)}`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard title="Revenue by branch" table={{ columns: ['Branch', 'Revenue'], rows: rev.map((x) => [x.name, formatMoney(x.value)]) }}>{rev.length ? <HBarChart data={rev} labelKey="name" valueKey="value" name="Revenue" color={SERIES[0]} format={fmtCompact} /> : <NoData />}</ChartCard>
        <ChartCard title="Profit by branch" table={{ columns: ['Branch', 'Profit'], rows: profit.map((x) => [x.name, formatMoney(x.value)]) }}>{profit.length ? <HBarChart data={profit} labelKey="name" valueKey="value" name="Profit" colorByRow={(x) => (Number(x.value) >= 0 ? STATUS.good : STATUS.critical)} format={fmtCompact} /> : <NoData />}</ChartCard>
        <ChartCard title="Margin by branch" table={{ columns: ['Branch', 'Margin %'], rows: margin.map((x) => [x.name, `${x.value}%`]) }}>{margin.length ? <HBarChart data={margin} labelKey="name" valueKey="value" name="Margin %" color={SERIES[2]} format={(n) => `${n}%`} /> : <NoData />}</ChartCard>
      </div>

      <ChartCard title="Monthly revenue — group and top branches" subtitle="Last 12 months" legend={[{ label: 'Group', color: SERIES[0] }, ...series.map((s, i) => ({ label: s.name, color: SERIES[(i + 1) % 4] }))]}
        table={{ columns: ['Month', 'Group', ...series.map((s) => s.name)], rows: merged.map((m) => [fmtMonth(m.month), formatMoney(m.group), ...series.map((s) => formatMoney(Number((m as unknown as Record<string, number>)[`b${s.id}`])))]) }}>
        {merged.some((m) => m.group) ? <TrendChart data={merged} xKey="month" series={[{ key: 'group', label: 'Group' }, ...series.map((s) => ({ key: `b${s.id}`, label: s.name }))]} /> : <NoData text="No revenue in the last 12 months" />}
      </ChartCard>

      <div className="space-y-2">
        <h3 className="font-display text-[15px] font-semibold">Branch scorecard</h3>
        {!live.length ? <EmptyState title="No branch activity in this period" hint="Assign projects and people to branches in the Assign tab." /> : (
          <Table>
            <Thead><tr><Th>Branch</Th><Th>Revenue</Th><Th>vs target</Th><Th>Expenses</Th><Th>Profit</Th><Th>Margin</Th><Th>Receivable</Th><Th>Projects</Th><Th>People</Th><Th>Leads / win</Th><Th>NCR</Th><Th>Delay (d)</Th></tr></Thead>
            <Tbody>{d.branches.filter((b) => live.includes(b)).map((b) => (
              <Tr key={b.id}>
                <Td><span className="font-medium">{b.name}</span><span className="block text-xs text-[--steel]">{b.code}{b.region ? ` · ${b.region}` : ''}</span></Td>
                <Td>{formatMoney(b.invoiced)}</Td>
                <Td className="min-w-[110px]">{b.target_achievement_pct !== null ? <><span className="text-xs">{b.target_achievement_pct}%</span><Bar value={b.target_achievement_pct} max={100} tone={b.target_achievement_pct >= 90 ? 'green' : b.target_achievement_pct >= 60 ? 'amber' : 'rust'} /></> : <span className="text-xs text-[--steel]">no target</span>}</Td>
                <Td>{formatMoney(b.expenses)}</Td><Td className={b.profit < 0 ? 'text-[--rust] font-medium' : ''}>{formatMoney(b.profit)}</Td><Td>{pct(b.margin_pct)}</Td><Td>{formatMoney(b.receivables)}</Td>
                <Td>{b.active_projects}</Td><Td>{b.headcount}</Td><Td>{b.leads} · {pct(b.win_rate_pct)}</Td><Td className={b.open_ncrs ? 'text-[--amber-dark]' : ''}>{b.open_ncrs}</Td><Td className={b.delay_days ? 'text-[--rust]' : ''}>{b.delay_days}</Td>
              </Tr>
            ))}
              <Tr><Td><b>Group total</b></Td><Td><b>{formatMoney(t.invoiced)}</b></Td><Td /><Td><b>{formatMoney(t.expenses)}</b></Td><Td><b>{formatMoney(t.profit)}</b></Td><Td><b>{pct(t.margin_pct)}</b></Td><Td><b>{formatMoney(t.receivables)}</b></Td><Td><b>{t.active_projects}</b></Td><Td><b>{t.headcount}</b></Td><Td><b>{t.leads}</b></Td><Td><b>{t.open_ncrs}</b></Td><Td><b>{t.delay_days}</b></Td></Tr>
            </Tbody>
          </Table>
        )}
      </div>

      {d.regions.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-display text-[15px] font-semibold">Regional performance</h3>
          <div className="grid gap-4 lg:grid-cols-2">
            <ChartCard title="Profit by region" table={{ columns: ['Region', 'Profit'], rows: d.regions.map((x) => [x.region, formatMoney(x.profit)]) }}>
              <ColumnChart data={d.regions as unknown as Record<string, unknown>[]} xKey="region" series={[{ key: 'profit', label: 'Profit' }]} colorByRow={(x) => (Number(x.profit) >= 0 ? STATUS.good : STATUS.critical)} />
            </ChartCard>
            <Table><Thead><tr><Th>Region</Th><Th>Branches</Th><Th>Revenue</Th><Th>Profit</Th><Th>Margin</Th><Th>People</Th></tr></Thead>
              <Tbody>{d.regions.map((x) => <Tr key={x.region}><Td>{x.region}</Td><Td>{x.branches}</Td><Td>{formatMoney(x.invoiced)}</Td><Td>{formatMoney(x.profit)}</Td><Td>{pct(x.margin_pct)}</Td><Td>{x.headcount}</Td></Tr>)}</Tbody></Table>
          </div>
        </div>
      )}
      <p className="text-xs text-[--steel]">Revenue = non-draft invoices dated in the period, expenses = approved site expenses, both attributed through each project’s branch. “Unassigned” holds records not yet given a branch so group totals always add up. <Badge tone="neutral">{d.from} → {d.to}</Badge></p>
    </div>
  );
}
