import { useState } from 'react';
import { useAssignRecordsMutation, useGetAssignableQuery, useGetBranchesQuery, useGetBranchPnlQuery, useGetProfitabilityQuery } from '../api/branchApi';
import type { Entity } from '../types/branch.types';
import { RangePicker, useRange } from './OverviewTab';
import { Badge, Button, EmptyState, ErrorState, Input, LoadingState, Select, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import { formatMoney, humanize } from '../../shared/utils/format';
import { runWithToast } from '../../finance/components/shared';

const pct = (v: number | null) => (v === null ? '—' : `${v}%`);

/* ------------------------------------------------------------- reports */
export function ReportsTab() {
  const r = useRange();
  const [view, setView] = useState<'pnl' | 'projects'>('pnl');
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3"><RangePicker r={r} />
        <div className="inline-flex rounded-lg border border-[--line] overflow-hidden text-xs print:hidden">{([['pnl', 'Consolidated P&L'], ['projects', 'Project profitability']] as const).map(([k, l]) => <button key={k} onClick={() => setView(k)} className={`px-3 py-2 ${view === k ? 'bg-[--navy] text-white' : 'bg-white text-[--steel]'}`}>{l}</button>)}</div>
        <Button variant="secondary" className="ml-auto print:hidden" onClick={() => window.print()}>Print / save PDF</Button></div>
      {view === 'pnl' ? <Pnl from={r.from} to={r.to} /> : <Projects from={r.from} to={r.to} />}
    </div>
  );
}

function Pnl({ from, to }: { from: string; to: string }) {
  const { data, isLoading, isError } = useGetBranchPnlQuery({ from, to });
  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState message="Group reports are available to Super Admin, CEO and HR Manager." />;
  const d = data.data;
  return (
    <div className="space-y-2">
      <div><h2 className="font-display text-lg font-semibold">Consolidated profit & loss by branch</h2><p className="text-xs text-[--steel]">{d.from} → {d.to} · revenue = invoices raised, costs = approved expenses by category</p></div>
      <div className="overflow-x-auto">
        <Table>
          <Thead><tr><Th>Branch</Th><Th>Revenue</Th>{d.categories.map((c) => <Th key={c}>{humanize(c)}</Th>)}<Th>Total costs</Th><Th>Profit</Th><Th>Margin</Th><Th>Collected</Th></tr></Thead>
          <Tbody>
            {d.rows.map((x) => <Tr key={x.id}><Td><span className="font-medium">{x.name}</span><span className="block text-xs text-[--steel]">{x.code}</span></Td><Td>{formatMoney(x.revenue)}</Td>{d.categories.map((c) => <Td key={c}>{x.categories[c] ? formatMoney(x.categories[c]) : '—'}</Td>)}<Td>{formatMoney(x.expenses)}</Td><Td className={x.profit < 0 ? 'text-[--rust] font-medium' : 'font-medium'}>{formatMoney(x.profit)}</Td><Td>{pct(x.margin_pct)}</Td><Td>{formatMoney(x.collected)}</Td></Tr>)}
            <Tr><Td><b>Group total</b></Td><Td><b>{formatMoney(d.totals.revenue)}</b></Td>{d.categories.map((c) => <Td key={c}><b>{formatMoney(d.totals.categories[c] ?? 0)}</b></Td>)}<Td><b>{formatMoney(d.totals.expenses)}</b></Td><Td><b>{formatMoney(d.totals.profit)}</b></Td><Td><b>{pct(d.totals.margin_pct)}</b></Td><Td><b>{formatMoney(d.totals.collected)}</b></Td></Tr>
          </Tbody>
        </Table>
      </div>
      <p className="text-xs text-[--steel]">No inter-branch eliminations are applied: transfers between branches are not tracked separately yet.</p>
    </div>
  );
}

function Projects({ from, to }: { from: string; to: string }) {
  const { data, isLoading, isError } = useGetProfitabilityQuery({ from, to });
  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState message="Could not load project profitability." />;
  const rows = data.data.projects;
  return !rows.length ? <EmptyState title="No project revenue or costs in this period" /> : (
    <Table><Thead><tr><Th>Project</Th><Th>Branch</Th><Th>Revenue</Th><Th>Expenses</Th><Th>Profit</Th><Th>Margin</Th></tr></Thead>
      <Tbody>{rows.map((p) => <Tr key={p.id}><Td>{p.name}<span className="block text-xs text-[--steel]">{p.code}</span></Td><Td>{p.branch}</Td><Td>{formatMoney(p.revenue)}</Td><Td>{formatMoney(p.expenses)}</Td><Td className={p.profit < 0 ? 'text-[--rust] font-medium' : 'font-medium'}>{formatMoney(p.profit)}</Td>
        <Td>{p.margin_pct !== null ? <Badge tone={p.margin_pct < 0 ? 'rust' : p.margin_pct < 15 ? 'amber' : 'green'}>{p.margin_pct}%</Badge> : '—'}</Td></Tr>)}</Tbody></Table>
  );
}

/* -------------------------------------------------------------- assign */
const ENTITIES: { v: Entity; l: string }[] = [{ v: 'project', l: 'Projects' }, { v: 'employee', l: 'Employees' }, { v: 'lead', l: 'Leads' }, { v: 'warehouse', l: 'Warehouses' }, { v: 'equipment', l: 'Equipment' }];

export function AssignTab() {
  const { data: bs } = useGetBranchesQuery();
  const [entity, setEntity] = useState<Entity>('project');
  const [filterBranch, setFilterBranch] = useState<string>('none');
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState<number[]>([]);
  const [target, setTarget] = useState('');
  const { data, isLoading } = useGetAssignableQuery({ entity, branch_id: filterBranch === '' ? undefined : filterBranch === 'none' ? 'none' : Number(filterBranch), search: search || undefined });
  const [assign, st] = useAssignRecordsMutation();
  const rows = data?.data ?? [];
  const un = bs?.unassigned as number[] | null | undefined;
  const toggle = (id: number) => setPicked((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));

  return (
    <div className="space-y-4">
      <p className="text-sm text-[--steel] max-w-2xl">Choose which branch each project, employee, lead, warehouse and machine belongs to. Reports attribute money through the project’s branch, so assigning projects matters most.</p>
      <div className="flex flex-wrap gap-2">
        {ENTITIES.map((e, i) => <button key={e.v} onClick={() => { setEntity(e.v); setPicked([]); }} className={`px-3 py-2 rounded-lg border text-sm ${entity === e.v ? 'bg-[--navy] text-white border-[--navy]' : 'bg-white border-[--line] hover:border-[--navy]'}`}>{e.l}{un && un[i] ? <span className={`ml-1.5 text-[11px] font-mono ${entity === e.v ? 'text-white/80' : 'text-[--amber-dark]'}`}>{un[i]} unassigned</span> : null}</button>)}
      </div>
      <div className="flex flex-wrap gap-2 items-center">
        <Select value={filterBranch} onChange={(e) => { setFilterBranch(e.target.value); setPicked([]); }}><option value="none">Unassigned only</option><option value="">All branches</option>{bs?.data.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</Select>
        <div className="w-56"><Input placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <div className="ml-auto flex items-center gap-2"><span className="text-sm text-[--steel]">{picked.length} selected → </span>
          <Select value={target} onChange={(e) => setTarget(e.target.value)}><option value="">Choose branch…</option><option value="none">Remove from branch</option>{bs?.data.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</Select>
          <Button disabled={!picked.length || !target || st.isLoading} onClick={() => runWithToast(() => assign({ entity, ids: picked, branch_id: target === 'none' ? null : Number(target) }).unwrap(), 'Branch updated', () => setPicked([]))}>Assign</Button></div>
      </div>
      {isLoading ? <LoadingState /> : !rows.length ? <EmptyState title="Nothing here" hint={filterBranch === 'none' ? 'Everything of this type already has a branch.' : undefined} /> : (
        <div className="border border-[--line] rounded-xl bg-white divide-y divide-[--line] max-h-[460px] overflow-auto">
          <label className="flex items-center gap-3 px-3 py-2 text-xs bg-[--paper] sticky top-0"><input type="checkbox" checked={picked.length === rows.length} onChange={(e) => setPicked(e.target.checked ? rows.map((r) => r.id) : [])} />Select all ({rows.length})</label>
          {rows.map((r) => <label key={r.id} className="flex items-center gap-3 px-3 py-2 text-[13px] hover:bg-[--paper] cursor-pointer"><input type="checkbox" checked={picked.includes(r.id)} onChange={() => toggle(r.id)} /><span className="flex-1">{r.label}</span>{r.branch ? <Badge tone="navy">{r.branch}</Badge> : <Badge tone="amber">unassigned</Badge>}</label>)}
        </div>
      )}
    </div>
  );
}
