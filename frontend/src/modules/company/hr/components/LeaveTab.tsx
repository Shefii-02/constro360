import { useState, type FormEvent } from 'react';
import {
  useApplyLeaveMutation, useCancelLeaveMutation, useDecideLeaveMutation, useGetEmployeesQuery, useGetLeaveBalancesQuery, useGetLeaveCalendarQuery, useGetLeaveRequestsQuery, useGetLookupQuery,
} from '../api/hrApi';
import type { LeaveType } from '../types/hr.types';
import { useUserRoles } from '../hooks/useUserRoles';
import { Badge, Button, EmptyState, ErrorState, Field, Input, LoadingState, Select, StatusBadge, Table, Tbody, Td, Textarea, Th, Thead, Tr } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { today } from '../../shared/utils/format';
import { runWithToast } from '../../finance/components/shared';

export function LeaveTab({ canApprove }: { canApprove: boolean }) {
  const [view, setView] = useState<'mine' | 'approvals' | 'all' | 'calendar'>('mine');
  const [applyOpen, setApplyOpen] = useState(false);
  const views: [typeof view, string, boolean][] = [['mine', 'My leave', true], ['approvals', 'Approvals', canApprove], ['all', 'All requests', canApprove], ['calendar', 'Team calendar', true]];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border border-[--line] overflow-hidden text-xs">
          {views.filter((v) => v[2]).map(([k, l]) => <button key={k} onClick={() => setView(k)} className={`px-3 py-2 ${view === k ? 'bg-[--navy] text-white' : 'bg-white text-[--steel]'}`}>{l}</button>)}
        </div>
        <Button className="ml-auto" onClick={() => setApplyOpen(true)}>+ Apply for leave</Button>
      </div>
      {view === 'mine' && <Mine />}
      {(view === 'approvals' || view === 'all') && <Requests scope={view} />}
      {view === 'calendar' && <Calendar />}
      {applyOpen && <ApplyModal onClose={() => setApplyOpen(false)} />}
    </div>
  );
}

function Mine() {
  const bal = useGetLeaveBalancesQuery();
  return (
    <div className="space-y-5">
      {bal.isLoading ? <LoadingState /> : bal.isError ? <ErrorState message="You need an employee profile to use leave. Ask HR to link your login." /> : (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          {bal.data?.data.map((b) => (
            <div key={b.leave_type_id} className="bg-white border border-[--line] rounded-xl p-4">
              <div className="text-[11px] font-mono uppercase text-[--steel]">{b.name}{!b.is_paid && ' (unpaid)'}</div>
              <div className="font-display text-2xl font-bold mt-1">{b.quota > 0 ? b.balance : '—'}<span className="text-xs font-normal text-[--steel]">{b.quota > 0 ? ` / ${b.quota}` : ''}</span></div>
              <div className="text-xs text-[--steel]">{b.used} used{b.pending ? ` · ${b.pending} pending` : ''}</div>
            </div>
          ))}
        </div>
      )}
      <Requests scope="mine" />
    </div>
  );
}

function Requests({ scope }: { scope: 'mine' | 'approvals' | 'all' }) {
  const [status, setStatus] = useState(scope === 'all' ? 'pending' : '');
  const { data, isLoading, isError } = useGetLeaveRequestsQuery({ scope, status: status || undefined });
  const [decide] = useDecideLeaveMutation();
  const [cancel] = useCancelLeaveMutation();
  const [remarks, setRemarks] = useState<{ id: number; decision: 'approved' | 'rejected' } | null>(null);
  const [text, setText] = useState('');

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        {scope !== 'approvals' && <Select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="cancelled">Cancelled</option></Select>}
        <h3 className="text-[13.5px] font-semibold">{scope === 'mine' ? 'My requests' : scope === 'approvals' ? 'Waiting for your decision' : 'Leave requests'}</h3>
      </div>
      {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load leave requests." /> : !data?.data.length ? <EmptyState title="Nothing here" /> : (
        <Table>
          <Thead><tr>{scope !== 'mine' && <Th>Employee</Th>}<Th>Type</Th><Th>From</Th><Th>To</Th><Th>Days</Th><Th>Reason</Th><Th>Status</Th><Th /></tr></Thead>
          <Tbody>{data.data.map((l) => (
            <Tr key={l.id}>
              {scope !== 'mine' && <Td>{l.employee}<span className="block text-xs text-[--steel]">{l.employee_code}</span></Td>}
              <Td>{l.leave_type}</Td><Td>{l.from_date.slice(0, 10)}</Td><Td>{l.to_date.slice(0, 10)}</Td><Td>{Number(l.days)}{l.half_day ? ' (half)' : ''}</Td>
              <Td className="max-w-[220px] truncate" >{l.reason ?? '—'}{l.decision_remarks && <span className="block text-xs text-[--steel]">{l.decided_by_name}: {l.decision_remarks}</span>}</Td>
              <Td><StatusBadge status={l.status} /></Td>
              <Td className="space-x-3 whitespace-nowrap text-xs">
                {scope !== 'mine' && l.status === 'pending' && <>
                  <button className="text-[--green] font-medium" onClick={() => { setRemarks({ id: l.id, decision: 'approved' }); setText(''); }}>Approve</button>
                  <button className="text-[--rust] font-medium" onClick={() => { setRemarks({ id: l.id, decision: 'rejected' }); setText(''); }}>Reject</button>
                </>}
                {scope === 'mine' && ['pending', 'approved'].includes(l.status) && l.to_date.slice(0, 10) >= today() && <button className="text-[--rust] font-medium" onClick={() => { if (confirm('Cancel this leave?')) runWithToast(() => cancel(l.id).unwrap(), 'Leave cancelled'); }}>Cancel</button>}
              </Td>
            </Tr>
          ))}</Tbody>
        </Table>
      )}
      <Modal open={!!remarks} onClose={() => setRemarks(null)} title={remarks?.decision === 'approved' ? 'Approve leave' : 'Reject leave'}>
        <div className="space-y-3">
          <Field label="Remarks (optional)"><Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} /></Field>
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setRemarks(null)}>Cancel</Button>
            <Button variant={remarks?.decision === 'rejected' ? 'danger' : 'primary'} onClick={() => remarks && runWithToast(() => decide({ id: remarks.id, decision: remarks.decision, remarks: text || undefined }).unwrap(), `Leave ${remarks.decision}`, () => setRemarks(null))}>{remarks?.decision === 'approved' ? 'Approve' : 'Reject'}</Button></div>
        </div>
      </Modal>
    </div>
  );
}

function Calendar() {
  const [month, setMonth] = useState(today().slice(0, 7));
  const { data, isLoading } = useGetLeaveCalendarQuery(month);
  const [y, m] = month.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const days = new Date(y, m, 0).getDate();
  const cells = Array.from({ length: first.getDay() + days }, (_, i) => (i < first.getDay() ? null : i - first.getDay() + 1));
  const on = (d: number) => {
    const key = `${month}-${String(d).padStart(2, '0')}`;
    return { away: data?.data.filter((l) => l.from_date.slice(0, 10) <= key && l.to_date.slice(0, 10) >= key) ?? [], holiday: data?.holidays.find((h) => h.holiday_date.slice(0, 10) === key) };
  };
  return (
    <div className="space-y-3">
      <Input className="w-44" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
      {isLoading ? <LoadingState /> : (
        <div className="grid grid-cols-7 gap-px bg-[--line] border border-[--line] rounded-lg overflow-hidden text-xs">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d} className="bg-[--paper] p-2 font-semibold text-[--steel]">{d}</div>)}
          {cells.map((d, i) => {
            if (d === null) return <div key={i} className="bg-white min-h-[84px]" />;
            const { away, holiday } = on(d);
            return (
              <div key={i} className={`min-h-[84px] p-1.5 ${holiday ? 'bg-[--amber-bg]' : 'bg-white'}`}>
                <div className="font-semibold text-[--ink]">{d}</div>
                {holiday && <div className="text-[--amber-dark]">{holiday.name}</div>}
                {away.slice(0, 3).map((l) => <div key={l.id} className="truncate"><Badge tone="navy">{l.employee.split(' ')[0]}</Badge></div>)}
                {away.length > 3 && <div className="text-[--steel]">+{away.length - 3} more</div>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ApplyModal({ onClose }: { onClose: () => void }) {
  const types = (useGetLookupQuery('leave-types').data?.data ?? []) as unknown as LeaveType[];
  const bal = useGetLeaveBalancesQuery();
  const [apply, st] = useApplyLeaveMutation();
  const { isHrAdmin } = useUserRoles();
  const staff = useGetEmployeesQuery({ per_page: 100, status: 'active' }, { skip: !isHrAdmin });
  const [f, setF] = useState({ employee_id: '', leave_type_id: '', from_date: today(), to_date: today(), half_day: false, reason: '' });
  const b = bal.data?.data.find((x) => String(x.leave_type_id) === f.leave_type_id);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    runWithToast(() => apply({ employee_id: f.employee_id ? Number(f.employee_id) : undefined, leave_type_id: Number(f.leave_type_id), from_date: f.from_date, to_date: f.half_day ? f.from_date : f.to_date, half_day: f.half_day, reason: f.reason || undefined }).unwrap(), 'Leave request sent', onClose);
  };
  return (
    <Modal open onClose={onClose} title="Apply for leave">
      <form onSubmit={submit} className="space-y-3">
        {isHrAdmin && (
          <Field label="Employee" hint="Leave on behalf of someone else. Leave blank for yourself.">
            <Select value={f.employee_id} onChange={(e) => setF({ ...f, employee_id: e.target.value })}>
              <option value="">Myself</option>
              {staff.data?.data.map((emp) => <option key={emp.id} value={emp.id}>{emp.name} · {emp.employee_code}</option>)}
            </Select>
          </Field>
        )}
        <Field label="Leave type" hint={b && b.quota > 0 ? `${b.balance} day(s) available` : undefined}>
          <Select required value={f.leave_type_id} onChange={(e) => setF({ ...f, leave_type_id: e.target.value })}><option value="">Select…</option>{types.filter((t) => t.active).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="From"><Input type="date" required value={f.from_date} onChange={(e) => setF({ ...f, from_date: e.target.value, to_date: e.target.value > f.to_date ? e.target.value : f.to_date })} /></Field>
          <Field label="To"><Input type="date" required disabled={f.half_day} value={f.half_day ? f.from_date : f.to_date} min={f.from_date} onChange={(e) => setF({ ...f, to_date: e.target.value })} /></Field>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.half_day} onChange={(e) => setF({ ...f, half_day: e.target.checked })} />Half day</label>
        <Field label="Reason"><Textarea rows={3} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
        <p className="text-xs text-[--steel]">Sundays and company holidays are not counted.</p>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={st.isLoading}>Submit</Button></div>
      </form>
    </Modal>
  );
}
