import { useGetHrDashboardQuery } from '../api/hrApi';
import { ChartCard, ColumnChart, fmtCompact, fmtDay, fmtMonth, fmtNum, HBarChart, KpiTile, NoData, SERIES, TrendChart } from '../../shared/components/charts/charts';
import { EmptyState, ErrorState, LoadingState } from '../../shared/components/ui';
import { humanize } from '../../shared/utils/format';

export function HrDashboardTab({ onTab }: { onTab: (k: string) => void }) {
  const { data, isLoading, isError } = useGetHrDashboardQuery();
  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState message="The HR dashboard is available to HR admins, the CEO and super admins." />;
  const d = data.data;
  const marked = d.today.present + d.today.half_day;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <KpiTile label="Headcount" value={d.headcount} sub={`${d.field_staff} field staff`} />
        <KpiTile label="Present today" value={`${marked} / ${d.headcount}`} sub={`${d.today.late} late · ${d.today.not_marked} not marked`} tone="good" />
        <KpiTile label="On leave today" value={d.today.on_leave} />
        <KpiTile label="Pending leave" value={d.pending_leave} tone={d.pending_leave ? 'warning' : 'good'} sub="awaiting approval" />
        <KpiTile label="New joiners (30 d)" value={d.new_joiners_30d} sub={`${d.exits_90d} exits in 90 d`} />
        <KpiTile label="Attrition (90 d)" value={`${d.attrition_pct}%`} tone={d.attrition_pct > 10 ? 'critical' : 'neutral'} sub="exits / (active + exits)" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard className="lg:col-span-2" title="Attendance — last 14 days" legend={[{ label: 'Present / half day', color: SERIES[0] }, { label: 'Late', color: SERIES[1] }]}
          table={{ columns: ['Date', 'Present', 'Late'], rows: d.attendance_trend.map((t) => [t.date, t.present, t.late]) }}>
          <TrendChart data={d.attendance_trend} xKey="date" xFormat={fmtDay} format={fmtNum} series={[{ key: 'present', label: 'Present / half day' }, { key: 'late', label: 'Late' }]} />
        </ChartCard>
        <ChartCard title="Headcount by department" table={{ columns: ['Department', 'People'], rows: d.by_department.map((x) => [x.name, x.value]) }}>
          {d.by_department.length ? <HBarChart data={d.by_department} labelKey="name" valueKey="value" name="People" /> : <NoData />}
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard title="Employment type" table={{ columns: ['Type', 'People'], rows: d.by_type.map((x) => [humanize(x.name), x.value]) }}>
          {d.by_type.length ? <HBarChart data={d.by_type} labelKey="name" valueKey="value" name="People" color={SERIES[2]} /> : <NoData />}
        </ChartCard>
        <ChartCard title="Payroll cost — last runs" legend={[{ label: 'Gross', color: SERIES[0] }, { label: 'Net', color: SERIES[2] }]}
          table={{ columns: ['Month', 'Gross', 'Net'], rows: d.payroll.map((p) => [fmtMonth(p.month), fmtCompact(Number(p.total_gross)), fmtCompact(Number(p.total_net))]) }}>
          {d.payroll.length ? <ColumnChart data={d.payroll.map((p) => ({ month: p.month, gross: Number(p.total_gross), net: Number(p.total_net) }))} xKey="month" xFormat={fmtMonth} series={[{ key: 'gross', label: 'Gross' }, { key: 'net', label: 'Net', color: SERIES[2] }]} /> : <NoData text="No payroll runs yet" />}
        </ChartCard>
        <ChartCard title="Recruitment pipeline" subtitle={`${d.recruitment.open_positions} open position(s)`} table={{ columns: ['Stage', 'Candidates'], rows: d.recruitment.pipeline.map((x) => [humanize(x.name), x.value]) }}>
          {d.recruitment.pipeline.length ? <HBarChart data={d.recruitment.pipeline.map((x) => ({ name: humanize(x.name), value: x.value }))} labelKey="name" valueKey="value" name="Candidates" color={SERIES[3]} /> : <NoData text="No candidates yet" />}
        </ChartCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="bg-white border border-[--line] rounded-xl p-4">
          <div className="flex justify-between items-center mb-2"><h3 className="font-display text-[15px] font-semibold">Field staff live</h3><button className="text-xs text-[--navy]" onClick={() => onTab('tracking')}>Open map →</button></div>
          <p className="text-3xl font-display font-bold">{d.tracking.online}<span className="text-sm font-normal text-[--steel]"> online now</span></p>
          <p className="text-xs text-[--steel] mt-1">{d.tracking.on_duty} on duty (checked in, not out)</p>
        </div>
        <div className="bg-white border border-[--line] rounded-xl p-4">
          <h3 className="font-display text-[15px] font-semibold mb-2">Birthdays & anniversaries (30 d)</h3>
          {!d.birthdays.length && !d.anniversaries.length ? <p className="text-sm text-[--steel]">Nothing coming up.</p> : (
            <ul className="space-y-1.5 text-[13px]">
              {d.birthdays.map((b, i) => <li key={`b${i}`}>🎂 {b.name} <span className="text-[--steel]">— {b.in_days === 0 ? 'today' : `in ${b.in_days} d`}</span></li>)}
              {d.anniversaries.map((a, i) => <li key={`a${i}`}>🎉 {a.name} <span className="text-[--steel]">— {a.years} yr · {a.in_days === 0 ? 'today' : `in ${a.in_days} d`}</span></li>)}
            </ul>
          )}
        </div>
        <div className="bg-white border border-[--line] rounded-xl p-4">
          <h3 className="font-display text-[15px] font-semibold mb-2">Probation ending (30 d)</h3>
          {!d.probation_ending.length ? <p className="text-sm text-[--steel]">No one is due for confirmation.</p> : (
            <ul className="space-y-1.5 text-[13px]">{d.probation_ending.map((p) => <li key={p.id}>{p.name} <span className="text-[--steel]">— {p.probation_end_date.slice(0, 10)}</span></li>)}</ul>
          )}
        </div>
      </div>
      {!d.headcount && <EmptyState title="No employees yet" hint="Add people in the Employees tab." />}
    </div>
  );
}
