import { useState, type FormEvent } from 'react';
import {
  useCreateEmployeeFromUserMutation, useCreateEmployeeMutation, useDeleteEmployeeMutation, useGetAttendanceHistoryQuery, useGetEmployeeQuery, useGetEmployeesQuery,
  useGetLookupQuery, useGetOrgChartQuery, useGetReviewsQuery, useGetUnlinkedUsersQuery, useSaveSalaryMutation, useUpdateEmployeeMutation,
} from '../api/hrApi';
import type { Department, Designation, Employee, Shift } from '../types/hr.types';
import { Badge, Button, EmptyState, ErrorState, Field, Input, LoadingState, Select, StatusBadge, Table, Tbody, Td, Textarea, Th, Thead, Tr } from '../../shared/components/ui';
import { Drawer } from '../../shared/components/ui/drawer';
import { Modal } from '../../shared/components/ui/modal';
import { formatMoney, humanize } from '../../shared/utils/format';
import { runWithToast } from '../../finance/components/shared';
import { Tabs } from '../../clients/components/Tabs';

import { isoDate } from '../../shared/utils/format';
type Lookups = { departments: Department[]; designations: Designation[]; shifts: Shift[] };
function useLookups(): Lookups {
  const d = useGetLookupQuery('departments').data?.data as unknown as Department[] | undefined;
  const g = useGetLookupQuery('designations').data?.data as unknown as Designation[] | undefined;
  const s = useGetLookupQuery('shifts').data?.data as unknown as Shift[] | undefined;
  return { departments: d ?? [], designations: g ?? [], shifts: s ?? [] };
}
const dt = (v?: string | null) => (v ? v.slice(0, 10) : '');
const num = (v: unknown) => Number(v ?? 0);

/* ------------------------------------------------------------------ List */

export function EmployeesTab({ isAdmin }: { isAdmin: boolean }) {
  const [search, setSearch] = useState('');
  const [dept, setDept] = useState<number>();
  const [status, setStatus] = useState('active');
  const [view, setView] = useState<'list' | 'org'>('list');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Employee | 'new' | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const lk = useLookups();
  const { data, isLoading, isError } = useGetEmployeesQuery({ search, department_id: dept, status, page, per_page: 20 });
  const [remove] = useDeleteEmployeeMutation();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center">
        <div className="w-64"><Input aria-label="Search employees" placeholder="Search name, code, email, phone…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
        <div className="w-48"><Select aria-label="Department" value={dept ?? ''} onChange={(e) => { setDept(e.target.value ? Number(e.target.value) : undefined); setPage(1); }}><option value="">All departments</option>{lk.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></div>
        <div className="w-40"><Select aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="active">Active</option><option value="on_notice">On notice</option><option value="resigned">Resigned</option><option value="terminated">Terminated</option><option value="inactive">Inactive</option><option value="">All</option></Select></div>
        <div className="inline-flex rounded-lg border border-[--line] overflow-hidden text-xs">
          {(['list', 'org'] as const).map((v) => <button key={v} onClick={() => setView(v)} className={`px-3 py-2 ${view === v ? 'bg-[--navy] text-white' : 'bg-white text-[--steel]'}`}>{v === 'list' ? 'List' : 'Org chart'}</button>)}
        </div>
        {isAdmin && <div className="ml-auto flex gap-2"><Button variant="secondary" onClick={() => setLinkOpen(true)}>Link login user</Button><Button onClick={() => setEditing('new')}>+ Add employee</Button></div>}
      </div>

      {view === 'org' ? <OrgChart /> : isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load employees." /> : !data?.data.length ? <EmptyState title="No employees found" /> : (
        <>
          <Table>
            <Thead><tr><Th>Employee</Th><Th>Department / role</Th><Th>Contact</Th><Th>Type</Th><Th>Joined</Th><Th>Field</Th><Th>Status</Th><Th /></tr></Thead>
            <Tbody>{data.data.map((e) => (
              <Tr key={e.id}>
                <Td><button className="font-medium text-[--navy] hover:underline text-left" onClick={() => setOpenId(e.id)}>{e.name}</button><span className="block text-xs text-[--steel]">{e.employee_code}</span></Td>
                <Td>{e.department ?? '—'}<span className="block text-xs text-[--steel]">{e.designation ?? ''}</span></Td>
                <Td className="text-xs">{e.email ?? '—'}<span className="block text-[--steel]">{e.phone ?? ''}</span></Td>
                <Td className="capitalize">{humanize(e.employment_type)}</Td>
                <Td>{dt(e.join_date) || '—'}</Td>
                <Td>{e.is_field_staff ? <Badge tone="navy">📍 field</Badge> : '—'}</Td>
                <Td><StatusBadge status={e.status} /></Td>
                <Td className="space-x-3 text-xs whitespace-nowrap">
                  <button className="text-[--navy] font-medium" onClick={() => setOpenId(e.id)}>Open</button>
                  {isAdmin && <button className="text-[--navy] font-medium" onClick={() => setEditing(e)}>Edit</button>}
                  {isAdmin && <button className="text-[--rust] font-medium" onClick={() => { if (confirm(`Remove ${e.name}?`)) runWithToast(() => remove(e.id).unwrap(), 'Employee removed'); }}>Remove</button>}
                </Td>
              </Tr>
            ))}</Tbody>
          </Table>
          {data.meta.last_page > 1 && (
            <div className="flex items-center justify-between text-xs text-[--steel]"><span>Page {data.meta.current_page} of {data.meta.last_page} · {data.meta.total} people</span>
              <div className="flex gap-2"><Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button><Button variant="secondary" disabled={page >= data.meta.last_page} onClick={() => setPage(page + 1)}>Next</Button></div></div>
          )}
        </>
      )}

      <Drawer open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add employee' : 'Edit employee'} widthClassName="w-full sm:w-[600px]">
        {editing !== null && <EmployeeForm employee={editing === 'new' ? undefined : editing} lookups={lk} onDone={() => setEditing(null)} />}
      </Drawer>
      <Drawer open={openId !== null} onClose={() => setOpenId(null)} title="Employee profile" widthClassName="w-full sm:w-[680px]">
        {openId !== null && <EmployeeProfile id={openId} isAdmin={isAdmin} onEdit={(e) => { setOpenId(null); setEditing(e); }} />}
      </Drawer>
      <LinkUserModal open={linkOpen} onClose={() => setLinkOpen(false)} />
    </div>
  );
}

/* ------------------------------------------------------------------ Form */

function EmployeeForm({ employee, lookups, onDone }: { employee?: Employee; lookups: Lookups; onDone: () => void }) {
  const [create, cs] = useCreateEmployeeMutation();
  const [update, us] = useUpdateEmployeeMutation();
  const { data: all } = useGetEmployeesQuery({ status: 'active', per_page: 200 });
  const [f, setF] = useState<Record<string, unknown>>(() => ({ employment_type: 'full_time', status: 'active', is_field_staff: false, ...(employee ?? {}) }));
  const set = (k: string) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const val = (k: string) => String(f[k] ?? '');
  const FIELD_KEYS = ['name', 'email', 'phone', 'gender', 'date_of_birth', 'blood_group', 'join_date', 'probation_end_date', 'exit_date', 'department_id', 'designation_id', 'manager_id', 'shift_id', 'employment_type', 'status', 'work_location', 'is_field_staff', 'address', 'emergency_contact_name', 'emergency_contact_phone', 'pan', 'uan', 'bank_name', 'bank_account_no', 'bank_ifsc', 'notes'];

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const payload = Object.fromEntries(FIELD_KEYS.map((k) => [k, f[k] === '' || f[k] === undefined ? null : f[k]]).filter(([k, v]) => v !== null || employee || k === 'name')) as Partial<Employee>;
    if (payload.date_of_birth) payload.date_of_birth = dt(String(payload.date_of_birth));
    runWithToast(() => (employee ? update({ id: employee.id, data: payload }) : create(payload)).unwrap(), employee ? 'Employee updated' : 'Employee added', onDone);
  };
  const idSel = (k: string) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value ? Number(e.target.value) : null });

  return (
    <form onSubmit={submit} className="space-y-5">
      <Section title="Personal">
        <Field label="Full name"><Input required value={val('name')} onChange={set('name')} /></Field>
        <Field label="Gender"><Select value={val('gender')} onChange={set('gender')}><option value="">—</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></Select></Field>
        <Field label="Email"><Input type="email" value={val('email')} onChange={set('email')} /></Field>
        <Field label="Phone"><Input value={val('phone')} onChange={set('phone')} /></Field>
        <Field label="Date of birth"><Input type="date" value={dt(val('date_of_birth'))} onChange={set('date_of_birth')} /></Field>
        <Field label="Blood group"><Input value={val('blood_group')} onChange={set('blood_group')} maxLength={5} /></Field>
        <div className="col-span-2"><Field label="Address"><Textarea rows={2} value={val('address')} onChange={set('address')} /></Field></div>
        <Field label="Emergency contact"><Input value={val('emergency_contact_name')} onChange={set('emergency_contact_name')} /></Field>
        <Field label="Emergency phone"><Input value={val('emergency_contact_phone')} onChange={set('emergency_contact_phone')} /></Field>
      </Section>
      <Section title="Job">
        <Field label="Department"><Select value={val('department_id')} onChange={idSel('department_id')}><option value="">—</option>{lookups.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></Field>
        <Field label="Designation"><Select value={val('designation_id')} onChange={idSel('designation_id')}><option value="">—</option>{lookups.designations.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}</Select></Field>
        <Field label="Reports to"><Select value={val('manager_id')} onChange={idSel('manager_id')}><option value="">—</option>{all?.data.filter((m) => m.id !== employee?.id).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</Select></Field>
        <Field label="Shift"><Select value={val('shift_id')} onChange={idSel('shift_id')}><option value="">—</option>{lookups.shifts.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
        <Field label="Employment type"><Select value={val('employment_type')} onChange={set('employment_type')}><option value="full_time">Full time</option><option value="contract">Contract</option><option value="intern">Intern</option><option value="consultant">Consultant</option></Select></Field>
        <Field label="Status"><Select value={val('status')} onChange={set('status')}><option value="active">Active</option><option value="on_notice">On notice</option><option value="resigned">Resigned</option><option value="terminated">Terminated</option><option value="inactive">Inactive</option></Select></Field>
        <Field label="Joining date"><Input type="date" value={dt(val('join_date'))} onChange={set('join_date')} /></Field>
        <Field label="Probation ends"><Input type="date" value={dt(val('probation_end_date'))} onChange={set('probation_end_date')} /></Field>
        <Field label="Work location"><Input value={val('work_location')} onChange={set('work_location')} /></Field>
        <label className="flex items-center gap-2 text-sm mt-6"><input type="checkbox" checked={!!f.is_field_staff} onChange={(e) => setF({ ...f, is_field_staff: e.target.checked })} />Field staff (GPS tracked)</label>
      </Section>
      <Section title="Statutory & bank">
        <Field label="PAN"><Input value={val('pan')} onChange={set('pan')} maxLength={12} /></Field>
        <Field label="UAN"><Input value={val('uan')} onChange={set('uan')} /></Field>
        <Field label="Bank"><Input value={val('bank_name')} onChange={set('bank_name')} /></Field>
        <Field label="Account no."><Input value={val('bank_account_no')} onChange={set('bank_account_no')} /></Field>
        <Field label="IFSC"><Input value={val('bank_ifsc')} onChange={set('bank_ifsc')} maxLength={15} /></Field>
      </Section>
      <Field label="Notes"><Textarea rows={2} value={val('notes')} onChange={set('notes')} /></Field>
      <div className="flex justify-end gap-2 border-t border-[--line] pt-4"><Button type="button" variant="secondary" onClick={onDone}>Cancel</Button><Button type="submit" disabled={cs.isLoading || us.isLoading}>{employee ? 'Save changes' : 'Add employee'}</Button></div>
    </form>
  );
}
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <div><h4 className="text-[12px] font-mono uppercase tracking-wide text-[--steel] mb-2">{title}</h4><div className="grid grid-cols-2 gap-3">{children}</div></div>;
}

/* --------------------------------------------------------------- Profile */

function EmployeeProfile({ id, isAdmin, onEdit }: { id: number; isAdmin: boolean; onEdit: (e: Employee) => void }) {
  const { data, isLoading, isError } = useGetEmployeeQuery(id);
  const hist = useGetAttendanceHistoryQuery({ employeeId: id });
  const reviews = useGetReviewsQuery({ employee_id: id });
  const [salaryOpen, setSalaryOpen] = useState(false);
  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState message="Could not load this employee." />;
  const e = data.data;
  const R = ({ l, v }: { l: string; v?: string | number | null }) => <div className="flex justify-between gap-4 py-2"><span className="text-[12.5px] text-[--steel]">{l}</span><span className="text-[13.5px] text-right">{v || '—'}</span></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <div><h3 className="font-display text-lg font-semibold">{e.name}</h3><p className="text-sm text-[--steel]">{[e.designation, e.department].filter(Boolean).join(' · ')} · {e.employee_code}</p></div>
        <div className="flex gap-2"><StatusBadge status={e.status} />{isAdmin && <Button variant="secondary" onClick={() => onEdit(e)}>Edit</Button>}</div>
      </div>
      <Tabs defaultKey="overview" tabs={[
        { key: 'overview', label: 'Overview', content: (
          <div className="grid md:grid-cols-2 gap-4">
            <div className="border border-[--line] rounded-lg px-4 divide-y divide-[--line] bg-white">
              <R l="Email" v={e.email} /><R l="Phone" v={e.phone} /><R l="Gender" v={e.gender} /><R l="Date of birth" v={dt(e.date_of_birth)} /><R l="Blood group" v={e.blood_group} />
              <R l="Emergency" v={[e.emergency_contact_name, e.emergency_contact_phone].filter(Boolean).join(' · ')} /><R l="Address" v={e.address} />
            </div>
            <div className="border border-[--line] rounded-lg px-4 divide-y divide-[--line] bg-white">
              <R l="Reports to" v={e.manager} /><R l="Type" v={humanize(e.employment_type)} /><R l="Shift" v={e.shift} /><R l="Joined" v={dt(e.join_date)} /><R l="Probation ends" v={dt(e.probation_end_date)} />
              <R l="Location" v={e.work_location} /><R l="Field staff" v={e.is_field_staff ? 'Yes (GPS tracked)' : 'No'} />
            </div>
            <div className="md:col-span-2 grid grid-cols-4 gap-3 text-center">
              {([['Present', e.attendance_this_month.present], ['Half days', e.attendance_this_month.half_day], ['Late', e.attendance_this_month.late], ['Hours', e.attendance_this_month.worked_hours]] as const).map(([l, v]) => (
                <div key={l} className="bg-white border border-[--line] rounded-lg p-3"><div className="text-xl font-display font-bold">{v}</div><div className="text-[11px] text-[--steel] uppercase">{l} · this month</div></div>
              ))}
            </div>
            {e.reports.length > 0 && <div className="md:col-span-2 text-sm"><span className="text-[--steel]">Direct reports: </span>{e.reports.map((r) => r.name).join(', ')}</div>}
            {e.last_location && <div className="md:col-span-2 text-xs text-[--steel]">Last seen {e.last_location.recorded_at} · <a className="text-[--navy]" target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${e.last_location.lat},${e.last_location.lng}`}>view on map</a></div>}
          </div>
        ) },
        { key: 'leave', label: 'Leave balance', content: (
          <Table><Thead><tr><Th>Type</Th><Th>Quota</Th><Th>Used</Th><Th>Balance</Th></tr></Thead>
            <Tbody>{e.leave_balances.map((b) => <Tr key={b.code}><Td>{b.type}</Td><Td>{b.quota}</Td><Td>{b.used}</Td><Td className={b.balance < 0 ? 'text-[--rust]' : ''}>{b.balance}</Td></Tr>)}</Tbody></Table>
        ) },
        { key: 'attendance', label: 'Attendance', content: !hist.data?.data.length ? <EmptyState title="No attendance this month" /> : (
          <Table><Thead><tr><Th>Date</Th><Th>In</Th><Th>Out</Th><Th>Hours</Th><Th>Site</Th><Th>Status</Th></tr></Thead>
            <Tbody>{hist.data.data.map((a) => <Tr key={a.id}><Td>{a.date.slice(0, 10)}</Td><Td>{a.check_in_at?.slice(11, 16) ?? '—'}{a.is_late ? ' ⏰' : ''}</Td><Td>{a.check_out_at?.slice(11, 16) ?? '—'}</Td><Td>{(a.worked_minutes / 60).toFixed(1)}</Td><Td>{a.project ?? '—'}{a.check_in_in_geofence === false ? ' ⚠' : ''}</Td><Td><StatusBadge status={a.status} /></Td></Tr>)}</Tbody></Table>
        ) },
        ...(isAdmin ? [{ key: 'salary', label: 'Salary', content: (
          <div className="space-y-3">
            {e.salary ? (
              <div className="border border-[--line] rounded-lg px-4 divide-y divide-[--line] bg-white">
                <R l="Basic" v={formatMoney(num(e.salary.basic))} /><R l="HRA" v={formatMoney(num(e.salary.hra))} /><R l="Allowances" v={formatMoney(num(e.salary.allowances))} />
                <R l="Gross (monthly)" v={formatMoney(num(e.salary.basic) + num(e.salary.hra) + num(e.salary.allowances))} /><R l="PF" v={`${e.salary.pf_percent}% of basic`} /><R l="Professional tax" v={formatMoney(num(e.salary.professional_tax))} /><R l="TDS" v={formatMoney(num(e.salary.tds))} /><R l="Effective from" v={dt(e.salary.effective_from)} />
              </div>
            ) : <EmptyState title="No salary structure" hint="Set one so payroll can include this person." />}
            <Button onClick={() => setSalaryOpen(true)}>{e.salary ? 'Revise salary' : 'Set salary'}</Button>
            <SalaryModal open={salaryOpen} onClose={() => setSalaryOpen(false)} employeeId={id} current={e.salary} />
            <div className="border border-[--line] rounded-lg px-4 divide-y divide-[--line] bg-white"><R l="PAN" v={e.pan} /><R l="UAN" v={e.uan} /><R l="Bank" v={[e.bank_name, e.bank_account_no].filter(Boolean).join(' · ')} /><R l="IFSC" v={e.bank_ifsc} /></div>
          </div>
        ) }] : []),
        { key: 'reviews', label: 'Reviews', content: !reviews.data?.data.length ? <EmptyState title="No performance reviews" /> : (
          <ul className="space-y-2">{reviews.data.data.map((r) => <li key={r.id} className="bg-white border border-[--line] rounded-lg p-3 text-sm"><div className="flex justify-between"><b>{r.period}</b><span>{r.rating ?? '—'} / 5 · <StatusBadge status={r.status} /></span></div>{r.goals && <p className="text-[--steel] mt-1">Goals: {r.goals}</p>}</li>)}</ul>
        ) },
      ]} />
    </div>
  );
}

function SalaryModal({ open, onClose, employeeId, current }: { open: boolean; onClose: () => void; employeeId: number; current: { basic: string; hra: string; allowances: string; pf_percent: string; professional_tax: string; tds: string } | null }) {
  const [save, st] = useSaveSalaryMutation();
  const [f, setF] = useState({ basic: current?.basic ?? '', hra: current?.hra ?? '', allowances: current?.allowances ?? '', pf_percent: current?.pf_percent ?? '12', professional_tax: current?.professional_tax ?? '', tds: current?.tds ?? '', effective_from: isoDate() });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const n = (v: string) => Number(v || 0);
  return (
    <Modal open={open} onClose={onClose} title="Salary structure (monthly)">
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); runWithToast(() => save({ id: employeeId, data: { basic: n(f.basic), hra: n(f.hra), allowances: n(f.allowances), pf_percent: n(f.pf_percent), professional_tax: n(f.professional_tax), tds: n(f.tds), effective_from: f.effective_from } }).unwrap(), 'Salary saved', onClose); }}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Basic (₹)"><Input required type="number" min="0" value={f.basic} onChange={set('basic')} /></Field>
          <Field label="HRA (₹)"><Input type="number" min="0" value={f.hra} onChange={set('hra')} /></Field>
          <Field label="Other allowances (₹)"><Input type="number" min="0" value={f.allowances} onChange={set('allowances')} /></Field>
          <Field label="PF % of basic"><Input type="number" min="0" max="100" value={f.pf_percent} onChange={set('pf_percent')} /></Field>
          <Field label="Professional tax (₹)"><Input type="number" min="0" value={f.professional_tax} onChange={set('professional_tax')} /></Field>
          <Field label="TDS (₹/month)"><Input type="number" min="0" value={f.tds} onChange={set('tds')} /></Field>
          <Field label="Effective from"><Input type="date" value={f.effective_from} onChange={set('effective_from')} /></Field>
        </div>
        <p className="text-xs text-[--steel]">Gross = {formatMoney(n(f.basic) + n(f.hra) + n(f.allowances))} / month.</p>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={st.isLoading}>Save</Button></div>
      </form>
    </Modal>
  );
}

/* ---------------------------------------------------------- Link / Org chart */

function LinkUserModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data } = useGetUnlinkedUsersQuery(undefined, { skip: !open });
  const [link] = useCreateEmployeeFromUserMutation();
  return (
    <Modal open={open} onClose={onClose} title="Link login users to employee profiles">
      <p className="text-xs text-[--steel] mb-3">These portal users have no employee profile yet, so they cannot check in or be tracked.</p>
      {!data?.data.length ? <EmptyState title="Everyone is linked" /> : (
        <ul className="divide-y divide-[--line] border border-[--line] rounded-lg">{data.data.map((u) => (
          <li key={u.id} className="px-3 py-2 flex items-center justify-between"><span className="text-sm">{u.name}<span className="block text-xs text-[--steel]">{u.email}</span></span>
            <Button variant="secondary" onClick={() => runWithToast(() => link(u.id).unwrap(), 'Profile created')}>Create profile</Button></li>
        ))}</ul>
      )}
    </Modal>
  );
}

function OrgChart() {
  const { data, isLoading } = useGetOrgChartQuery();
  if (isLoading) return <LoadingState />;
  const rows = data?.data ?? [];
  const byMgr = new Map<number | null, typeof rows>();
  rows.forEach((r) => byMgr.set(r.manager_id, [...(byMgr.get(r.manager_id) ?? []), r]));
  const ids = new Set(rows.map((r) => r.id));
  const roots = rows.filter((r) => r.manager_id === null || !ids.has(r.manager_id));
  const Node = ({ n, depth }: { n: (typeof rows)[number]; depth: number }) => (
    <li>
      <div className="inline-flex items-center gap-2 bg-white border border-[--line] rounded-lg px-3 py-1.5 my-1"><span className="font-medium text-[13px]">{n.name}</span><span className="text-xs text-[--steel]">{[n.designation, n.department].filter(Boolean).join(' · ')}</span></div>
      {depth < 8 && (byMgr.get(n.id)?.length ?? 0) > 0 && <ul className="ml-6 pl-4 border-l border-[--line]">{byMgr.get(n.id)!.map((c) => <Node key={c.id} n={c} depth={depth + 1} />)}</ul>}
    </li>
  );
  return !rows.length ? <EmptyState title="No employees" /> : <ul>{roots.map((r) => <Node key={r.id} n={r} depth={0} />)}</ul>;
}
