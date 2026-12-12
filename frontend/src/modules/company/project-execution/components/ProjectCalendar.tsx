import { useMemo, useState } from 'react';
import { useGetProjectCalendarQuery } from '../api/projectApi';
import type { CalendarDay, CalendarEvent, CalendarEventType } from '../types/project.types';
import { WEATHER_OPTIONS } from '../../mobile/types/mobile.types';
import { Badge, Button, ErrorState, LoadingState } from '../../shared/components/ui';
import { humanize, isoDate } from '../../shared/utils/format';

const DAY = 86_400_000;
const toMs = (d: string) => Date.parse(`${d}T00:00:00Z`);
const fromMs = (n: number) => new Date(n).toISOString().slice(0, 10);
const addDays = (d: string, n: number) => fromMs(toMs(d) + n * DAY);
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const dow = (d: string) => (new Date(toMs(d)).getUTCDay() + 6) % 7; // Monday = 0

const WEATHER_ICON: Record<string, string> = { sunny: '☀️', partly_cloudy: '⛅', cloudy: '☁️', light_rain: '🌦️', heavy_rain: '🌧️', storm: '⛈️', fog: '🌫️', hot: '🥵' };
const weatherIcon = (w: string | null) => (w ? WEATHER_ICON[w] ?? '🌤️' : '');
const weatherLabel = (w: string | null) => WEATHER_OPTIONS.find((o) => o.value === w)?.label ?? w ?? '';

const TYPES: { key: CalendarEventType | 'report'; label: string; chip: string; tab?: string }[] = [
  { key: 'task', label: 'Tasks', chip: 'bg-[--navy]/10 text-[--navy] border-[--navy]/20', tab: 'tasks' },
  { key: 'activity', label: 'Activities', chip: 'bg-slate-100 text-slate-700 border-slate-200', tab: 'schedule' },
  { key: 'milestone', label: 'Milestones', chip: 'bg-[--amber-bg] text-[--amber] border-[--amber]/30', tab: 'milestones' },
  { key: 'snag', label: 'Snags', chip: 'bg-[--rust-bg] text-[--rust] border-[--rust]/20', tab: 'snags' },
  { key: 'inspection', label: 'Inspections', chip: 'bg-[--green-bg] text-[--green] border-[--green]/20' },
  { key: 'ncr', label: 'NCRs', chip: 'bg-[--rust-bg] text-[--rust] border-[--rust]/20' },
];
const typeInfo = (t: CalendarEventType) => TYPES.find((x) => x.key === t)!;

const kindText = (e: CalendarEvent) =>
  e.type === 'activity' ? ({ starts: 'starts', ends: 'ends', start_end: 'starts & ends', running: 'running' }[e.kind ?? 'running']) : '';
const ICON: Record<CalendarEventType, string> = { task: '☑', activity: '▶', milestone: '◆', snag: '⚠', inspection: '🔍', ncr: '⛔' };

function chipLabel(e: CalendarEvent) {
  const k = e.type === 'activity' ? (e.kind === 'ends' ? 'End: ' : e.kind === 'starts' ? 'Start: ' : '') : '';
  return `${ICON[e.type]} ${k}${e.title}`;
}

export function ProjectCalendar({ projectId, onGo }: { projectId: number; onGo?: (tab: string) => void }) {
  const todayStr = isoDate();
  const [cursor, setCursor] = useState(todayStr.slice(0, 7)); // YYYY-MM
  const [mode, setMode] = useState<'month' | 'agenda'>('month');
  const [selected, setSelected] = useState<string>(todayStr);
  const [hidden, setHidden] = useState<Set<string>>(new Set());

  const first = `${cursor}-01`;
  const monthEnd = addDays(`${fromMs(Date.UTC(+cursor.slice(0, 4), +cursor.slice(5, 7), 1))}`, -1); // day before next month's 1st
  const gridStart = addDays(first, -dow(first));
  const gridEnd = addDays(monthEnd, 6 - dow(monthEnd));

  const { data, isLoading, isError, isFetching } = useGetProjectCalendarQuery({ projectId, from: gridStart, to: gridEnd }, { refetchOnMountOrArgChange: true });

  const cells = useMemo(() => {
    const out: string[] = [];
    for (let d = gridStart; d <= gridEnd; d = addDays(d, 1)) out.push(d);
    return out;
  }, [gridStart, gridEnd]);

  const shift = (n: number) => {
    const y = +cursor.slice(0, 4), m = +cursor.slice(5, 7) - 1 + n;
    const d = new Date(Date.UTC(y, m, 1));
    setCursor(d.toISOString().slice(0, 7));
  };
  const toggle = (k: string) => setHidden((h) => { const n = new Set(h); if (n.has(k)) n.delete(k); else n.add(k); return n; });

  const monthLabel = new Date(toMs(first)).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const dayOf = (d: string): CalendarDay | undefined => data?.days[d];
  const visibleEvents = (d: CalendarDay | undefined) => (d?.events ?? []).filter((e) => !hidden.has(e.type));
  const inMonth = (d: string) => d.slice(0, 7) === cursor;

  // Month-at-a-glance numbers (only days of this month)
  const totals = useMemo(() => {
    let reports = 0, labourDays = 0, lost = 0, overdue = 0;
    cells.filter(inMonth).forEach((d) => {
      const x = data?.days[d];
      if (!x) return;
      if (x.dpr) { reports++; lost += x.dpr.hours_lost; }
      labourDays += x.attendance?.present ?? 0;
      overdue += x.events.filter((e) => e.overdue).length;
    });
    return { reports, labourDays, lost, overdue };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, cells]);

  if (isLoading) return <LoadingState label="Loading calendar…" />;
  if (isError || !data) return <ErrorState message="Could not load the project calendar." />;

  const sel = dayOf(selected);
  const selDate = new Date(toMs(selected)).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

  const DayDetail = ({ date, compact = false }: { date: string; compact?: boolean }) => {
    const d = dayOf(date);
    const evs = visibleEvents(d);
    const groups = TYPES.map((t) => ({ t, items: evs.filter((e) => e.type === t.key) })).filter((g) => g.items.length);
    const empty = !d?.dpr && !d?.attendance && !d?.stock && !groups.length;
    return (
      <div className="space-y-3 text-sm text-[--ink]">
        {empty && <p className="text-[--steel]">Nothing recorded for this day.</p>}

        {d?.dpr && (
          <section className="rounded-lg border border-[--line] p-3 bg-white">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-[--steel]">Daily report</h4>
              {onGo && <button type="button" className="text-xs text-[--navy] hover:underline" onClick={() => onGo('reports')}>Open reports →</button>}
            </div>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
              <span>{weatherIcon(d.dpr.weather)} {weatherLabel(d.dpr.weather) || '—'}{d.dpr.temperature_c != null ? ` · ${d.dpr.temperature_c}°C` : ''}</span>
              <span>👷 {d.dpr.labour_count} on site</span>
              <span>📦 {d.dpr.materials_count} materials</span>
              <span>📷 {d.dpr.media_count} photos</span>
              {d.dpr.hindrances_count > 0 && <span className="text-[--rust]">⏱ {d.dpr.hours_lost} h lost ({d.dpr.hindrances_count} hindrance{d.dpr.hindrances_count > 1 ? 's' : ''})</span>}
            </div>
          </section>
        )}
        {!d?.dpr && d?.attendance && date < data.today && <p className="text-xs text-[--amber]">Labour was on site but no daily report was filed for this day.</p>}

        {(d?.attendance || d?.stock) && (
          <section className="grid grid-cols-2 gap-2">
            {d?.attendance && (
              <div className="rounded-lg border border-[--line] p-3 bg-white">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[--steel]">Attendance</h4>
                <div className="mt-1">{d.attendance.present} present · {d.attendance.half_day} half · {d.attendance.absent} absent</div>
              </div>
            )}
            {d?.stock && (
              <div className="rounded-lg border border-[--line] p-3 bg-white">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[--steel]">Stock movement</h4>
                <div className="mt-1">{d.stock.receipts} receipt{d.stock.receipts === 1 ? '' : 's'} · {d.stock.consumption} issue{d.stock.consumption === 1 ? '' : 's'}</div>
              </div>
            )}
          </section>
        )}

        {groups.map(({ t, items }) => (
          <section key={t.key}>
            <h4 className="text-xs font-semibold uppercase tracking-wide text-[--steel] mb-1">{t.label}</h4>
            <ul className="space-y-1">
              {items.map((e, i) => (
                <li key={`${e.type}-${e.id}-${i}`}>
                  <button
                    type="button"
                    disabled={!t.tab || !onGo}
                    onClick={() => t.tab && onGo?.(t.tab)}
                    className={`w-full text-left flex flex-wrap items-center gap-2 px-2.5 py-1.5 rounded-lg border ${t.chip} ${t.tab && onGo ? 'hover:brightness-95 cursor-pointer' : 'cursor-default'}`}
                  >
                    <span className="font-medium">{e.title}</span>
                    {kindText(e) && <span className="text-[11px] opacity-80">{kindText(e)}</span>}
                    {e.note && <span className="text-[11px] opacity-70">{e.note}</span>}
                    {e.overdue && <Badge tone="rust">Overdue</Badge>}
                    {e.status && !compact && <span className="ml-auto text-[11px] opacity-80">{humanize(e.status)}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    );
  };

  const agendaDays = cells.filter(inMonth).filter((d) => {
    const x = dayOf(d);
    return x && (x.dpr || x.attendance || x.stock || visibleEvents(x).length);
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <Button variant="secondary" aria-label="Previous month" onClick={() => shift(-1)}>‹</Button>
          <Button variant="secondary" aria-label="Next month" onClick={() => shift(1)}>›</Button>
        </div>
        <h3 className="font-display text-[17px] font-semibold text-[--ink] min-w-[150px]">{monthLabel}</h3>
        <Button variant="secondary" onClick={() => { setCursor(todayStr.slice(0, 7)); setSelected(todayStr); }}>Today</Button>
        {isFetching && <span className="text-xs text-[--steel]">Updating…</span>}
        <div className="ml-auto inline-flex rounded-lg border border-[--line] overflow-hidden text-sm">
          {(['month', 'agenda'] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)} className={`px-3 py-1.5 ${mode === m ? 'bg-[--navy] text-white' : 'bg-white text-[--ink] hover:bg-[--paper]'}`}>{m === 'month' ? 'Month' : 'Day by day'}</button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[--steel]">
        <span><b className="text-[--ink]">{totals.reports}</b> reports filed</span>
        <span><b className="text-[--ink]">{totals.labourDays}</b> labour-days</span>
        <span><b className={totals.lost ? 'text-[--rust]' : 'text-[--ink]'}>{totals.lost}</b> hours lost</span>
        <span><b className={totals.overdue ? 'text-[--rust]' : 'text-[--ink]'}>{totals.overdue}</b> overdue items</span>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Show on calendar">
        {TYPES.map((t) => (
          <button key={t.key} type="button" aria-pressed={!hidden.has(t.key)} onClick={() => toggle(t.key)}
            className={`px-2.5 py-1 rounded-full border text-xs ${hidden.has(t.key) ? 'bg-white text-[--steel] border-[--line] line-through' : t.chip}`}>{t.label}</button>
        ))}
      </div>

      {mode === 'month' ? (
        <div className="grid gap-4 lg:grid-cols-[1fr_340px] items-start">
          <div className="bg-white border border-[--line] rounded-xl overflow-hidden">
            <div className="grid grid-cols-7 bg-[--paper] border-b border-[--line] text-[11px] font-semibold uppercase tracking-wide text-[--steel]">
              {WEEKDAYS.map((w, i) => <div key={w} className={`px-2 py-2 ${i >= 5 ? 'text-[--steel]/70' : ''}`}>{w}</div>)}
            </div>
            <div className="grid grid-cols-7">
              {cells.map((d) => {
                const x = dayOf(d);
                const evs = visibleEvents(x);
                const showEv = evs.filter((e) => !(e.type === 'activity' && e.kind === 'running'));
                const running = evs.filter((e) => e.type === 'activity' && e.kind === 'running').length;
                const labour = x?.dpr?.labour_count ?? x?.attendance?.present ?? 0;
                const isToday = d === data.today;
                const isSel = d === selected;
                const weekend = dow(d) >= 5;
                const missing = !!x?.attendance && !x.dpr && d < data.today;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSelected(d)}
                    aria-label={`${d}${showEv.length ? `, ${showEv.length} items` : ''}`}
                    aria-pressed={isSel}
                    className={`text-left min-h-[104px] p-1.5 border-b border-r border-[--line] flex flex-col gap-1 transition-colors ${inMonth(d) ? (weekend ? 'bg-[--paper]/60' : 'bg-white') : 'bg-[--paper] opacity-60'} ${isSel ? 'ring-2 ring-inset ring-[--navy]' : 'hover:bg-[--paper]'}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-[12px] w-6 h-6 flex items-center justify-center rounded-full ${isToday ? 'bg-[--rust] text-white font-semibold' : 'text-[--ink]'}`}>{+d.slice(8)}</span>
                      <span className="text-[11px] text-[--steel] flex items-center gap-1">
                        {x?.dpr?.weather && <span title={weatherLabel(x.dpr.weather)}>{weatherIcon(x.dpr.weather)}</span>}
                        {labour > 0 && <span title="Labour on site">👷{labour}</span>}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5 min-w-0">
                      {showEv.slice(0, 3).map((e, i) => (
                        <span key={i} title={`${typeInfo(e.type).label}: ${e.title}`} className={`truncate text-[10.5px] leading-4 px-1 rounded border ${e.overdue ? 'bg-[--rust-bg] text-[--rust] border-[--rust]/30 font-medium' : typeInfo(e.type).chip}`}>{chipLabel(e)}</span>
                      ))}
                      {showEv.length > 3 && <span className="text-[10px] text-[--steel] px-1">+{showEv.length - 3} more</span>}
                    </div>
                    <div className="mt-auto flex flex-wrap items-center gap-x-1.5 text-[10px] text-[--steel]">
                      {running > 0 && <span title="Activities running">▶ {running} running</span>}
                      {x?.dpr && <span className="text-[--green]" title="Daily report filed">✓ report</span>}
                      {missing && <span className="text-[--amber]" title="Labour on site, no daily report">no report</span>}
                      {!!x?.dpr?.hours_lost && <span className="text-[--rust]" title="Hours lost to hindrances">⏱{x.dpr.hours_lost}h</span>}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <aside className="lg:sticky lg:top-4 space-y-3">
            <h3 className="font-display text-[15px] font-semibold text-[--ink]">{selDate}{selected === data.today ? ' · Today' : ''}</h3>
            {sel === undefined ? <p className="text-sm text-[--steel]">Pick a day in this month.</p> : <DayDetail date={selected} />}
          </aside>
        </div>
      ) : (
        <div className="space-y-3">
          {!agendaDays.length && <div className="p-6 text-sm text-[--steel] bg-white border border-[--line] rounded-xl">Nothing scheduled or recorded this month.</div>}
          {agendaDays.map((d) => (
            <section key={d} className={`bg-white border rounded-xl p-4 ${d === data.today ? 'border-[--rust]' : 'border-[--line]'}`}>
              <h4 className="font-display text-sm font-semibold text-[--ink] mb-2">
                {new Date(toMs(d)).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })}
                {d === data.today && <span className="ml-2 text-[--rust] text-xs">Today</span>}
              </h4>
              <DayDetail date={d} compact />
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
