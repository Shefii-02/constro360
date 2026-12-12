import type { Activity, Milestone, WbsItem } from '../types/project.types';
import { isoDate } from '../../shared/utils/format';

const DAY = 86_400_000;
const toDay = (d: string | null | undefined) => (d ? Math.floor(Date.parse(d.slice(0, 10) + 'T00:00:00Z') / DAY) : null);
const fmt = (day: number) => new Date(day * DAY).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });

const BAR: Record<Activity['status'], string> = {
  not_started: 'bg-slate-300',
  in_progress: 'bg-[--navy]',
  completed: 'bg-[--green]',
  delayed: 'bg-[--rust]',
};

const ROW = 34;
const LABEL_W = 220;

/** Plain CSS Gantt: planned bars, an actual-dates strip, milestone diamonds and a today line. */
export function GanttChart({ items, milestones }: { items: WbsItem[]; milestones: Milestone[] }) {
  const days: number[] = [];
  items.forEach((w) =>
    w.activities.forEach((a) => {
      [a.planned_start, a.planned_end, a.actual_start, a.actual_end].forEach((d) => {
        const n = toDay(d);
        if (n !== null) days.push(n);
      });
    }),
  );
  milestones.forEach((m) => {
    const n = toDay(m.target_date);
    if (n !== null) days.push(n);
  });
  const today = toDay(isoDate())!;

  if (!days.length) {
    return <div className="p-6 text-sm text-[--steel] bg-white border border-[--line] rounded-xl">Add activities with planned dates to see the Gantt chart.</div>;
  }

  const start = Math.min(...days, today) - 2;
  const end = Math.max(...days, today) + 2;
  const span = end - start;
  const pct = (d: number) => ((d - start) / span) * 100;
  const width = Math.max(900, span * 14);

  // Month gridlines
  const months: { label: string; day: number }[] = [];
  const cur = new Date(start * DAY);
  cur.setUTCDate(1);
  while (Math.floor(cur.getTime() / DAY) <= end) {
    const day = Math.floor(cur.getTime() / DAY);
    if (day >= start) months.push({ day, label: cur.toLocaleDateString('en-IN', { month: 'short', year: '2-digit', timeZone: 'UTC' }) });
    cur.setUTCMonth(cur.getUTCMonth() + 1);
  }

  type Row =
    | { kind: 'wbs'; item: WbsItem; from: number | null; to: number | null }
    | { kind: 'act'; act: Activity }
    | { kind: 'ms'; ms: Milestone };
  const rows: Row[] = [];
  items.forEach((w) => {
    const pts = w.activities.flatMap((a) => [toDay(a.planned_start), toDay(a.planned_end)]).filter((n): n is number => n !== null);
    rows.push({ kind: 'wbs', item: w, from: pts.length ? Math.min(...pts) : null, to: pts.length ? Math.max(...pts) : null });
    w.activities.forEach((a) => rows.push({ kind: 'act', act: a }));
  });
  milestones.forEach((m) => rows.push({ kind: 'ms', ms: m }));

  const lines = (
    <>
      {months.map((m) => (
        <div key={m.day} className="absolute top-0 bottom-0 border-l border-[--line]" style={{ left: `${pct(m.day)}%` }} />
      ))}
      <div className="absolute top-0 bottom-0 border-l-2 border-[--rust] z-10" style={{ left: `${pct(today)}%` }} title="Today" />
    </>
  );

  return (
    <div className="bg-white border border-[--line] rounded-xl overflow-x-auto">
      <div style={{ minWidth: LABEL_W + width }}>
        <div className="flex border-b border-[--line] bg-[--paper] text-xs text-[--steel]">
          <div className="shrink-0 px-3 py-2 font-semibold sticky left-0 bg-[--paper] z-20" style={{ width: LABEL_W }}>Activity</div>
          <div className="relative flex-1" style={{ height: 32 }}>
            {months.map((m) => (
              <div key={m.day} className="absolute top-0 bottom-0 border-l border-[--line] pl-1 pt-2" style={{ left: `${pct(m.day)}%` }}>{m.label}</div>
            ))}
          </div>
        </div>

        {rows.map((r, i) => {
          const label =
            r.kind === 'wbs' ? <span className="font-semibold">{r.item.name}</span>
            : r.kind === 'act' ? <span className="pl-4">{r.act.name}</span>
            : <span className="text-[--amber]">◆ {r.ms.name}</span>;
          return (
            <div key={i} className="flex border-b border-[--line]" style={{ height: ROW }}>
              <div className="shrink-0 px-3 flex items-center text-[13px] text-[--ink] truncate sticky left-0 bg-white z-20 border-r border-[--line]" style={{ width: LABEL_W }}>{label}</div>
              <div className="relative flex-1">
                {lines}
                {r.kind === 'wbs' && r.from !== null && r.to !== null && (
                  <div className="absolute rounded-sm bg-[--ink]/70" style={{ left: `${pct(r.from)}%`, width: `${Math.max(pct(r.to + 1) - pct(r.from), 0.4)}%`, top: 12, height: 8 }} />
                )}
                {r.kind === 'act' && (() => {
                  const a = r.act;
                  const ps = toDay(a.planned_start), pe = toDay(a.planned_end), as = toDay(a.actual_start), ae = toDay(a.actual_end) ?? (as !== null ? today : null);
                  return (
                    <>
                      {ps !== null && pe !== null && (
                        <div className={`absolute rounded ${BAR[a.status]} opacity-90 text-[10px] text-white px-1 truncate`} style={{ left: `${pct(ps)}%`, width: `${Math.max(pct(pe + 1) - pct(ps), 0.4)}%`, top: 5, height: 16 }}
                          title={`${a.name}: ${fmt(ps)} → ${fmt(pe)} (${a.status.replace('_', ' ')})`} />
                      )}
                      {as !== null && ae !== null && (
                        <div className="absolute rounded-sm bg-[--ink]/50" style={{ left: `${pct(as)}%`, width: `${Math.max(pct(ae + 1) - pct(as), 0.4)}%`, top: 24, height: 4 }} title={`Actual: ${fmt(as)} → ${fmt(ae)}`} />
                      )}
                    </>
                  );
                })()}
                {r.kind === 'ms' && toDay(r.ms.target_date) !== null && (
                  <div className={`absolute w-3.5 h-3.5 rotate-45 ${r.ms.actual_date ? 'bg-[--green]' : 'bg-[--amber]'}`} style={{ left: `calc(${pct(toDay(r.ms.target_date)!)}% - 7px)`, top: 10 }} title={`${r.ms.name} — ${fmt(toDay(r.ms.target_date)!)}`} />
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-4 px-3 py-2 text-xs text-[--steel] border-t border-[--line]">
        <span><i className="inline-block w-3 h-2 bg-slate-300 mr-1" />Not started</span>
        <span><i className="inline-block w-3 h-2 bg-[--navy] mr-1" />In progress</span>
        <span><i className="inline-block w-3 h-2 bg-[--green] mr-1" />Completed</span>
        <span><i className="inline-block w-3 h-2 bg-[--rust] mr-1" />Delayed</span>
        <span><i className="inline-block w-3 h-1 bg-[--ink]/50 mr-1" />Actual dates</span>
        <span className="text-[--rust]">| Today</span>
      </div>
    </div>
  );
}
