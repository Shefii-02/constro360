import { useState, type FormEvent } from 'react';
import {
  useAddBranchUsersMutation, useDeleteBranchMutation, useGetAllUsersQuery, useGetBranchesQuery, useGetBranchQuery, useRemoveBranchUserMutation, useSaveBranchMutation, useSetDefaultBranchMutation,
} from '../api/branchApi';
import type { Branch, BranchType } from '../types/branch.types';
import { Badge, Button, EmptyState, ErrorState, Field, Input, LoadingState, Select, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { Drawer } from '../../shared/components/ui/drawer';
import { ChartCard, ColumnChart, fmtCompact, fmtMonth, HBarChart, KpiTile, NoData, SERIES, TrendChart } from '../../shared/components/charts/charts';
import { Bar, runWithToast } from '../../finance/components/shared';
import { formatMoney, humanize } from '../../shared/utils/format';

const TYPES: { v: BranchType; l: string }[] = [{ v: 'head_office', l: 'Head office' }, { v: 'regional', l: 'Regional office' }, { v: 'branch', l: 'Branch' }, { v: 'site_office', l: 'Site office' }];
const pct = (v: number | null) => (v === null ? '—' : `${v}%`);

export function BranchesTab() {
  const { data, isLoading, isError } = useGetBranchesQuery();
  const [del] = useDeleteBranchMutation();
  const [edit, setEdit] = useState<Branch | 'new' | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState message="Could not load branches." />;
  const rows = data.data;
  const depth = (b: Branch): number => { let d = 0; let p = b.parent_id; while (p && d < 6) { const x = rows.find((r) => r.id === p); if (!x) break; d++; p = x.parent_id; } return d; };
  // order: parents before children
  const ordered: Branch[] = [];
  const add = (parent: number | null) => rows.filter((r) => r.parent_id === parent || (parent === null && r.parent_id && !rows.some((x) => x.id === r.parent_id))).forEach((r) => { if (!ordered.includes(r)) { ordered.push(r); add(r.id); } });
  add(null);
  rows.forEach((r) => { if (!ordered.includes(r)) ordered.push(r); });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><p className="text-sm text-[--steel] max-w-2xl">Head office, regional offices, branches and site offices. Projects, people, leads, warehouses and equipment belong to a branch; group reports roll everything up.</p><Button onClick={() => setEdit('new')}>+ New branch</Button></div>
      {!ordered.length ? <EmptyState title="No branches" /> : (
        <Table>
          <Thead><tr><Th>Branch</Th><Th>Type</Th><Th>Region</Th><Th>Head</Th><Th>Projects</Th><Th>People</Th><Th>Users</Th><Th>Status</Th><Th /></tr></Thead>
          <Tbody>{ordered.map((b) => (
            <Tr key={b.id}>
              <Td><span style={{ paddingLeft: depth(b) * 18 }} className="inline-block"><button className="font-medium text-[--navy] hover:underline" onClick={() => setOpenId(b.id)}>{depth(b) > 0 ? '↳ ' : ''}{b.name}</button><span className="block text-xs text-[--steel]">{b.code}{b.city ? ` · ${b.city}` : ''}</span></span></Td>
              <Td className="capitalize">{humanize(b.type)}</Td><Td>{b.region ?? '—'}</Td><Td>{b.head_name ?? '—'}</Td><Td>{b.projects}</Td><Td>{b.employees}</Td><Td>{b.users}</Td>
              <Td><Badge tone={b.status === 'active' ? 'green' : 'neutral'}>{b.status}</Badge></Td>
              <Td className="space-x-3 text-xs whitespace-nowrap"><button className="text-[--navy] font-medium" onClick={() => setOpenId(b.id)}>Open</button><button className="text-[--navy] font-medium" onClick={() => setEdit(b)}>Edit</button>
                {!b.is_head_office && <button className="text-[--rust] font-medium" onClick={() => { if (confirm(`Delete ${b.name}?`)) runWithToast(() => del(b.id).unwrap(), 'Branch deleted'); }}>Delete</button>}</Td>
            </Tr>
          ))}</Tbody>
        </Table>
      )}
      {edit !== null && <BranchModal b={edit === 'new' ? undefined : edit} branches={rows} onClose={() => setEdit(null)} />}
      <Drawer open={openId !== null} onClose={() => setOpenId(null)} title="Branch" widthClassName="w-full sm:w-[680px]">{openId !== null && <Detail id={openId} />}</Drawer>
    </div>
  );
}

function BranchModal({ b, branches, onClose }: { b?: Branch; branches: Branch[]; onClose: () => void }) {
  const { data: users } = useGetAllUsersQuery();
  const [save, st] = useSaveBranchMutation();
  const [f, setF] = useState({ code: b?.code ?? '', name: b?.name ?? '', type: (b?.type ?? 'branch') as BranchType, parent_id: String(b?.parent_id ?? ''), region: b?.region ?? '', address: b?.address ?? '', city: b?.city ?? '', state: b?.state ?? '', gstin: b?.gstin ?? '',
    phone: b?.phone ?? '', email: b?.email ?? '', head_user_id: String(b?.head_user_id ?? ''), status: b?.status ?? 'active', annual_revenue_target: b?.annual_revenue_target ?? '', annual_profit_target: b?.annual_profit_target ?? '' });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = (v: string) => (v === '' ? null : Number(v));
    runWithToast(() => save({ id: b?.id, data: { code: f.code, name: f.name, type: f.type, parent_id: f.parent_id ? Number(f.parent_id) : null, region: f.region || null, address: f.address || null, city: f.city || null, state: f.state || null, gstin: f.gstin || null,
      phone: f.phone || null, email: f.email || null, head_user_id: f.head_user_id ? Number(f.head_user_id) : null, status: f.status as Branch['status'], annual_revenue_target: n(String(f.annual_revenue_target)) as never, annual_profit_target: n(String(f.annual_profit_target)) as never } }).unwrap(), 'Branch saved', onClose);
  };
  return (
    <Modal open onClose={onClose} title={b ? `Edit ${b.name}` : 'New branch'} width="max-w-2xl">
      <form onSubmit={submit} className="space-y-3">
        <div className="grid grid-cols-3 gap-3">
          <Field label="Code"><Input required value={f.code} onChange={set('code')} placeholder="BLR" maxLength={20} /></Field>
          <div className="col-span-2"><Field label="Name"><Input required value={f.name} onChange={set('name')} /></Field></div>
          <Field label="Type"><Select value={f.type} disabled={!!b?.is_head_office} onChange={set('type')}>{TYPES.map((t) => <option key={t.v} value={t.v}>{t.l}</option>)}</Select></Field>
          <Field label="Reports into"><Select value={f.parent_id} onChange={set('parent_id')}><option value="">— none (top level)</option>{branches.filter((x) => x.id !== b?.id).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select></Field>
          <Field label="Region"><Input value={f.region} onChange={set('region')} placeholder="South" /></Field>
          <Field label="City"><Input value={f.city} onChange={set('city')} /></Field><Field label="State"><Input value={f.state} onChange={set('state')} /></Field><Field label="GSTIN"><Input value={f.gstin} onChange={set('gstin')} maxLength={15} /></Field>
          <Field label="Phone"><Input value={f.phone} onChange={set('phone')} /></Field><Field label="Email"><Input type="email" value={f.email} onChange={set('email')} /></Field>
          <Field label="Branch head"><Select value={f.head_user_id} onChange={set('head_user_id')}><option value="">—</option>{users?.data.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select></Field>
          <Field label="Annual revenue target (₹)"><Input type="number" min="0" value={f.annual_revenue_target} onChange={set('annual_revenue_target')} /></Field>
          <Field label="Annual profit target (₹)"><Input type="number" value={f.annual_profit_target} onChange={set('annual_profit_target')} /></Field>
          <Field label="Status"><Select value={f.status} onChange={set('status')}><option value="active">Active</option><option value="inactive">Inactive</option></Select></Field>
        </div>
        <Field label="Address"><Input value={f.address} onChange={set('address')} /></Field>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={st.isLoading}>Save</Button></div>
      </form>
    </Modal>
  );
}

function Detail({ id }: { id: number }) {
  const { data, isLoading, isError } = useGetBranchQuery(id);
  const { data: all } = useGetAllUsersQuery();
  const [addUsers] = useAddBranchUsersMutation();
  const [removeUser] = useRemoveBranchUserMutation();
  const [setDefault] = useSetDefaultBranchMutation();
  const [pick, setPick] = useState('');
  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState message="You are not assigned to this branch." />;
  const b = data.data; const y = b.ytd_with_children;
  const cats = b.expense_by_category.map((c) => ({ category: humanize(c.category), total: Number(c.total) }));

  return (
    <div className="space-y-5">
      <div><div className="flex items-center gap-2"><h3 className="font-display text-lg font-semibold">{b.name}</h3><Badge tone="navy">{b.code}</Badge><Badge tone="neutral">{humanize(b.type)}</Badge></div>
        <p className="text-xs text-[--steel]">{[b.parent ? `Under ${b.parent}` : null, b.region, b.city, b.state, b.head_name ? `Head: ${b.head_name}` : null].filter(Boolean).join(' · ')}</p></div>

      <div className="grid grid-cols-2 gap-3">
        <KpiTile label="Revenue (YTD)" value={fmtCompact(y.invoiced)} sub={b.children.length ? 'incl. sub-branches' : undefined} /><KpiTile label="Profit (YTD)" value={fmtCompact(y.profit)} tone={y.profit >= 0 ? 'good' : 'critical'} sub={`margin ${pct(y.margin_pct)}`} />
        <KpiTile label="Receivables" value={fmtCompact(y.receivables)} /><KpiTile label="People · projects" value={`${b.ytd.headcount} · ${b.ytd.active_projects}`} sub="this branch only" />
      </div>
      {(b.target_progress.revenue !== null || b.target_progress.profit !== null) && (
        <div className="bg-white border border-[--line] rounded-xl p-4 space-y-3 text-[13px]">
          {b.target_progress.revenue !== null && <div><div className="flex justify-between"><span>Revenue target ({fmtCompact(Number(b.annual_revenue_target))})</span><b>{b.target_progress.revenue}%</b></div><Bar value={b.target_progress.revenue} max={100} tone={b.target_progress.revenue >= 90 ? 'green' : 'amber'} /></div>}
          {b.target_progress.profit !== null && <div><div className="flex justify-between"><span>Profit target ({fmtCompact(Number(b.annual_profit_target))})</span><b>{b.target_progress.profit}%</b></div><Bar value={Math.max(0, b.target_progress.profit)} max={100} tone="green" /></div>}
        </div>
      )}
      <ChartCard title="Revenue, expenses & profit" subtitle="Last 12 months" legend={[{ label: 'Revenue', color: SERIES[0] }, { label: 'Expenses', color: SERIES[1] }, { label: 'Profit', color: SERIES[2] }]} table={{ columns: ['Month', 'Revenue', 'Expenses', 'Profit'], rows: b.monthly.map((m) => [fmtMonth(m.month), formatMoney(m.revenue), formatMoney(m.expenses), formatMoney(m.profit)]) }}>
        {b.monthly.some((m) => m.revenue || m.expenses) ? <TrendChart data={b.monthly as unknown as Record<string, unknown>[]} xKey="month" height={200} series={[{ key: 'revenue', label: 'Revenue' }, { key: 'expenses', label: 'Expenses' }, { key: 'profit', label: 'Profit' }]} /> : <NoData height={200} />}
      </ChartCard>
      <div className="grid sm:grid-cols-2 gap-4">
        <ChartCard title="Spend by category (YTD)" table={{ columns: ['Category', 'Spend'], rows: cats.map((c) => [c.category, formatMoney(c.total)]) }}>{cats.length ? <HBarChart data={cats} labelKey="category" valueKey="total" name="Spend" color={SERIES[1]} format={fmtCompact} /> : <NoData />}</ChartCard>
        <ChartCard title="People by department" table={{ columns: ['Department', 'People'], rows: b.employees_by_department.map((e) => [e.name, e.value]) }}>{b.employees_by_department.length ? <ColumnChart data={b.employees_by_department} xKey="name" series={[{ key: 'value', label: 'People' }]} format={(n) => String(n)} height={180} /> : <NoData />}</ChartCard>
      </div>

      <div className="space-y-2"><h4 className="text-[12px] font-mono uppercase tracking-wide text-[--steel]">Projects ({b.projects.length})</h4>
        {!b.projects.length ? <p className="text-sm text-[--steel]">No projects assigned.</p> : <Table><Thead><tr><Th>Project</Th><Th>Revenue</Th><Th>Expenses</Th><Th>Margin</Th></tr></Thead><Tbody>{b.projects.map((p) => <Tr key={p.id}><Td>{p.name}<span className="block text-xs text-[--steel]">{p.project_code}</span></Td><Td>{formatMoney(p.invoiced)}</Td><Td>{formatMoney(p.expenses)}</Td><Td>{pct(p.margin_pct)}</Td></Tr>)}</Tbody></Table>}</div>

      <div className="space-y-2"><h4 className="text-[12px] font-mono uppercase tracking-wide text-[--steel]">Branch users ({b.users.length})</h4>
        <ul className="bg-white border border-[--line] rounded-lg divide-y divide-[--line]">{b.users.map((u) => (
          <li key={u.id} className="px-3 py-2 flex items-center gap-2 text-[13px]"><span className="flex-1">{u.name}<span className="block text-xs text-[--steel]">{u.email}</span></span>{u.is_default ? <Badge tone="green">default</Badge> : <button className="text-xs text-[--navy]" onClick={() => runWithToast(() => setDefault({ id, userId: u.id }).unwrap(), 'Default branch set')}>Make default</button>}
            <button className="text-xs text-[--rust]" onClick={() => runWithToast(() => removeUser({ id, userId: u.id }).unwrap(), 'User removed')}>Remove</button></li>
        ))}</ul>
        <div className="flex gap-2"><Select value={pick} onChange={(e) => setPick(e.target.value)}><option value="">Add a user…</option>{all?.data.filter((u) => !b.users.some((x) => x.id === u.id)).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select>
          <Button variant="secondary" disabled={!pick} onClick={() => runWithToast(() => addUsers({ id, user_ids: [Number(pick)] }).unwrap(), 'User added', () => setPick(''))}>Add</Button></div>
      </div>
    </div>
  );
}
