import { useState, type ReactNode } from 'react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { Card } from '../ui';

/**
 * Chart kit for the dashboards. Rules baked in: categorical hues come from one
 * fixed order (never cycled), a legend is always shown for 2+ series, one y-axis
 * only, thin rounded marks, recessive grid, and every chart can flip to a table.
 */

export const SERIES = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100'] as const;
export const STATUS = { good: '#3c8067', warning: '#c77f1c', critical: '#c1440e', neutral: '#a9b2bf' } as const;
const AXIS = '#6b7686';
const GRID = '#e1ded4';

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
export const fmtInr = (n: number) => `₹${inr.format(Math.round(n))}`;
export const fmtCompact = (n: number | null | undefined) => {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  const a = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (a >= 1e7) return `${sign}₹${(a / 1e7).toFixed(a >= 1e8 ? 0 : 2)} Cr`;
  if (a >= 1e5) return `${sign}₹${(a / 1e5).toFixed(a >= 1e6 ? 1 : 2)} L`;
  if (a >= 1e3) return `${sign}₹${(a / 1e3).toFixed(1)} K`;
  return `${sign}₹${Math.round(a)}`;
};
export const fmtNum = (n: number) => inr.format(n);
export const fmtMonth = (ym: string) => {
  const [y, m] = ym.split('-');
  return `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(m) - 1]} ${y.slice(2)}`;
};
export const fmtDay = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

export interface SeriesDef { key: string; label: string; color?: string }
const withColor = (s: SeriesDef[]) => s.map((x, i) => ({ ...x, color: x.color ?? SERIES[i % SERIES.length] }));

/* ------------------------------------------------------------------ KPI tile */

export function KpiTile({ label, value, sub, tone = 'neutral' }: {
  label: string; value: ReactNode; sub?: ReactNode; tone?: 'neutral' | 'good' | 'warning' | 'critical';
}) {
  const edge = { neutral: 'border-l-[--navy]', good: 'border-l-[--green]', warning: 'border-l-[--amber-dark]', critical: 'border-l-[--rust]' }[tone];
  return (
    <div className={`bg-white rounded-xl border border-[--line] border-l-4 ${edge} p-4`}>
      <div className="font-mono text-[10.5px] uppercase tracking-wide text-[--steel]">{label}</div>
      <div className="font-display text-2xl font-bold text-[--ink] mt-1.5 leading-tight">{value}</div>
      {sub && <div className="text-xs text-[--steel] mt-1">{sub}</div>}
    </div>
  );
}

/* ----------------------------------------------------------------- ChartCard */

export function ChartCard({ title, subtitle, children, table, legend, className = '' }: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  table?: { columns: string[]; rows: (string | number)[][] };
  legend?: { label: string; color: string }[];
  className?: string;
}) {
  const [asTable, setAsTable] = useState(false);
  return (
    <Card className={`border border-[--line] ${className}`}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <h3 className="font-display text-[15px] font-semibold text-[--ink]">{title}</h3>
          {subtitle && <p className="text-xs text-[--steel] mt-0.5">{subtitle}</p>}
        </div>
        {table && (
          <button className="text-xs text-[--steel] hover:text-[--ink] underline-offset-2 hover:underline whitespace-nowrap" onClick={() => setAsTable((v) => !v)}>
            {asTable ? 'Chart view' : 'Table view'}
          </button>
        )}
      </div>
      {legend && legend.length > 1 && !asTable && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 mb-2">
          {legend.map((l) => (
            <span key={l.label} className="inline-flex items-center gap-1.5 text-xs text-[--ink]">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ background: l.color }} />{l.label}
            </span>
          ))}
        </div>
      )}
      {asTable && table ? (
        <div className="overflow-auto max-h-72">
          <table className="w-full text-xs">
            <thead><tr>{table.columns.map((c) => <th key={c} className="text-left font-semibold text-[--steel] py-1.5 pr-3 border-b border-[--line]">{c}</th>)}</tr></thead>
            <tbody>{table.rows.map((r, i) => (
              <tr key={i}>{r.map((c, j) => <td key={j} className="py-1.5 pr-3 border-b border-[--line] text-[--ink]">{c}</td>)}</tr>
            ))}</tbody>
          </table>
        </div>
      ) : children}
    </Card>
  );
}

export function NoData({ height = 220, text = 'No data yet' }: { height?: number; text?: string }) {
  return <div className="flex items-center justify-center text-sm text-[--steel] bg-[--paper] rounded-lg" style={{ height }}>{text}</div>;
}

/* ------------------------------------------------------------------- Tooltip */

function Tip({ active, payload, label, format, labelFormat }: {
  active?: boolean; payload?: { name?: string; value?: number; color?: string; fill?: string; dataKey?: string }[];
  label?: string; format: (n: number) => string; labelFormat?: (l: string) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-[--line] rounded-lg shadow-md px-3 py-2 text-xs min-w-[130px]">
      {label !== undefined && <div className="font-semibold text-[--ink] mb-1">{labelFormat ? labelFormat(String(label)) : label}</div>}
      {payload.map((p) => (
        <div key={String(p.dataKey)} className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-[--steel]"><span className="w-2 h-2 rounded-sm" style={{ background: p.color ?? p.fill }} />{p.name}</span>
          <span className="font-mono text-[--ink]">{format(Number(p.value ?? 0))}</span>
        </div>
      ))}
    </div>
  );
}

const axisProps = { tick: { fill: AXIS, fontSize: 11 }, axisLine: { stroke: GRID }, tickLine: false } as const;

/* ---------------------------------------------------------------- Line / Area */

export function TrendChart({ data, xKey, series, format = fmtCompact, xFormat = fmtMonth, height = 260, area = false }: {
  data: Record<string, unknown>[]; xKey: string; series: SeriesDef[]; format?: (n: number) => string;
  xFormat?: (s: string) => string; height?: number; area?: boolean;
}) {
  const s = withColor(series);
  const common = { data, margin: { top: 8, right: 12, left: 0, bottom: 0 } };
  const grid = <CartesianGrid stroke={GRID} strokeDasharray="3 3" vertical={false} />;
  const axes = (<>
    <XAxis dataKey={xKey} tickFormatter={xFormat} {...axisProps} />
    <YAxis tickFormatter={(v) => format(Number(v))} width={64} {...axisProps} />
    <Tooltip content={<Tip format={format} labelFormat={xFormat} />} cursor={{ stroke: AXIS, strokeDasharray: '3 3' }} />
  </>);
  return (
    <ResponsiveContainer width="100%" height={height}>
      {area ? (
        <AreaChart {...common}>{grid}{axes}
          {s.map((x) => <Area key={x.key} type="monotone" dataKey={x.key} name={x.label} stroke={x.color} fill={x.color} fillOpacity={0.12} strokeWidth={2} dot={false} activeDot={{ r: 4, stroke: '#fff', strokeWidth: 2 }} />)}
        </AreaChart>
      ) : (
        <LineChart {...common}>{grid}{axes}
          {s.map((x) => <Line key={x.key} type="monotone" dataKey={x.key} name={x.label} stroke={x.color} strokeWidth={2} dot={false} activeDot={{ r: 4, stroke: '#fff', strokeWidth: 2 }} />)}
        </LineChart>
      )}
    </ResponsiveContainer>
  );
}

/* --------------------------------------------------------------- Column chart */

export function ColumnChart({ data, xKey, series, stacked = false, format = fmtCompact, xFormat = (s) => s, height = 240, colorByRow }: {
  data: Record<string, unknown>[]; xKey: string; series: SeriesDef[]; stacked?: boolean; format?: (n: number) => string;
  xFormat?: (s: string) => string; height?: number; colorByRow?: (row: Record<string, unknown>) => string;
}) {
  const s = withColor(series);
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }} barCategoryGap="28%">
        <CartesianGrid stroke={GRID} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey={xKey} tickFormatter={xFormat} {...axisProps} />
        <YAxis tickFormatter={(v) => format(Number(v))} width={64} allowDecimals={false} {...axisProps} />
        <Tooltip content={<Tip format={format} labelFormat={xFormat} />} cursor={{ fill: 'rgba(14,42,71,0.05)' }} />
        {s.map((x, i) => (
          <Bar key={x.key} dataKey={x.key} name={x.label} fill={x.color} stackId={stacked ? 'a' : undefined} maxBarSize={28}
            radius={stacked ? (i === s.length - 1 ? [4, 4, 0, 0] : 0) : [4, 4, 0, 0]}
            stroke={stacked ? '#fff' : undefined} strokeWidth={stacked ? 2 : 0}>
            {colorByRow && data.map((row, idx) => <Cell key={idx} fill={colorByRow(row)} />)}
          </Bar>
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

/* ------------------------------------------------------- Horizontal bar chart */

export function HBarChart({ data, labelKey, valueKey, name = 'Value', color = SERIES[0], format = fmtNum, colorByRow, height }: {
  data: Record<string, unknown>[]; labelKey: string; valueKey: string; name?: string; color?: string;
  format?: (n: number) => string; colorByRow?: (row: Record<string, unknown>) => string; height?: number;
}) {
  const h = height ?? Math.max(120, data.length * 34 + 20);
  return (
    <ResponsiveContainer width="100%" height={h}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 56, left: 0, bottom: 0 }} barCategoryGap="30%">
        <XAxis type="number" hide />
        <YAxis type="category" dataKey={labelKey} width={120} {...axisProps} axisLine={false}
          tickFormatter={(v: string) => (String(v).length > 18 ? `${String(v).slice(0, 17)}…` : String(v).replace(/_/g, ' '))} />
        <Tooltip content={<Tip format={format} />} cursor={{ fill: 'rgba(14,42,71,0.05)' }} />
        <Bar dataKey={valueKey} name={name} fill={color} radius={[0, 4, 4, 0]} maxBarSize={18}
          label={{ position: 'right', fill: '#1b2430', fontSize: 11, formatter: (v: unknown) => format(Number(v)) }}>
          {colorByRow && data.map((row, i) => <Cell key={i} fill={colorByRow(row)} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
