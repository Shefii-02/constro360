import { useState, type FormEvent } from 'react';
import { useGetAttendanceBoardQuery, useGetAttendanceSummaryQuery, useGetEmployeesQuery, useMarkAttendanceMutation } from '../api/hrApi';
import { Badge, Button, EmptyState, ErrorState, Field, Input, LoadingState, Select, Table, Tbody, Td, Textarea, Th, Thead, Tr } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { KpiTile } from '../../shared/components/charts/charts';
import { today } from '../../shared/utils/format';
import { runWithToast } from '../../finance/components/shared';
import type { DayStatus } from '../types/hr.types';

const tone: Record<DayStatus, 'green' | 'amber' | 'rust' | 'neutral' | 'navy'> = { present: 'green', half_day: 'amber', absent: 'rust', on_leave: 'navy', holiday: 'neutral', weekly_off: 'neutral', not_marked: 'neutral' };
const label = (s: string) => s.replace(/_/g, ' ');
const hrs = (m: number) => `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;

export function AttendanceTab({ isAdmin }: { isAdmin: boolean }) {
  const [mode, setMode] = useState<'daily' | 'monthly'>('daily');
  const [date, setDate] = useState(today());
  const [month, setMonth] = useState(today().slice(0, 7));
  const [markOpen, setMarkOpen] = useState<{ employee_id?: number } | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border border-[--line] overflow-hidden text-xs">
          {(['daily', 'monthly'] as const).map((v) => <button key={v} onClick={() => setMode(v)} className={`px-3 py-2 capitalize ${mode === v ? 'bg-[--navy] text-white' : 'bg-white text-[--steel]'}`}>{v}</button>)}
        </div>
        {mode === 'daily' ? <Input className="w-44" type="date" value={date} onChange={(e) => setDate(e.target.value)} /> : <Input className="w-44" type="month" value={month} max={today().slice(0, 7)} onChange={(e) => setMonth(e.target.value)} />}
        {isAdmin && <Button className="ml-auto" onClick={() => setMarkOpen({})}>Mark / correct attendance</Button>}
      </div>
      {mode === 'daily' ? <Daily date={date} isAdmin={isAdmin} onMark={(id) => setMarkOpen({ employee_id: id })} /> : <Monthly month={month} />}
      {markOpen && <MarkModal initial={markOpen.employee_id} date={date} onClose={() => setMarkOpen(null)} />}
    </div>
  );
}

function Daily({ date, isAdmin, onMark }: { date: string; isAdmin: boolean; onMark: (id: number) => void }) {
  const { data, isLoading, isError } = useGetAttendanceBoardQuery({ date });
  const [q, setQ] = useState('');
  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState message="Could not load attendance." />;
  const s = data.summary;
  const rows = data.data.filter((r) => !q || r.name.toLowerCase().includes(q.toLowerCase()) || r.employee_code.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-4">
      {(s.holiday || s.weekly_off) && <div className="text-sm bg-[--amber-bg] text-[--amber-dark] rounded-lg px-3 py-2">{s.holiday ? `Holiday — ${s.holiday}` : 'Weekly off'}</div>}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <KpiTile label="Employees" value={s.total} />
        <KpiTile label="Present" value={s.present} tone="good" />
        <KpiTile label="Half day" value={s.half_day} tone="warning" />
        <KpiTile label="Late" value={s.late} tone={s.late ? 'warning' : 'good'} />
        <KpiTile label="On leave" value={s.on_leave} />
        <KpiTile label="Outside geofence" value={s.outside_geofence} tone={s.outside_geofence ? 'critical' : 'good'} sub={`${s.absent} absent · ${s.not_marked} not marked`} />
      </div>
      <div className="w-64"><Input placeholder="Filter by name / code…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {!rows.length ? <EmptyState title="No employees" /> : (
        <Table>
          <Thead><tr><Th>Employee</Th><Th>Status</Th><Th>Check-in</Th><Th>Check-out</Th><Th>Worked</Th><Th>Site</Th><Th>Location</Th>{isAdmin && <Th />}</tr></Thead>
          <Tbody>{rows.map((r) => (
            <Tr key={r.employee_id}>
              <Td>{r.name}<span className="block text-xs text-[--steel]">{r.employee_code}{r.department ? ` · ${r.department}` : ''}</span></Td>
              <Td><Badge tone={tone[r.status]}>{label(r.status)}</Badge>{r.is_late && <Badge tone="amber">late</Badge>}{r.leave_type && <span className="block text-xs text-[--steel]">{r.leave_type}</span>}</Td>
              <Td>{r.check_in_at?.slice(11, 16) ?? '—'}{r.source && r.source !== 'mobile' ? <span className="text-xs text-[--steel]"> ({r.source})</span> : null}</Td>
              <Td>{r.check_out_at?.slice(11, 16) ?? (r.check_in_at ? <span className="text-[--green] text-xs">on duty</span> : '—')}</Td>
              <Td>{r.worked_minutes ? hrs(r.worked_minutes) : '—'}</Td>
              <Td>{r.project ?? '—'}</Td>
              <Td className="text-xs">
                {r.check_in_in_geofence === false ? <span className="text-[--rust] font-medium">⚠ {r.check_in_distance_m} m away</span> : r.check_in_in_geofence ? <span className="text-[--green]">✓ at site</span> : '—'}
                {r.check_in_lat && <a className="block text-[--navy]" target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${r.check_in_lat},${r.check_in_lng}`}>map</a>}
              </Td>
              {isAdmin && <Td><button className="text-xs text-[--navy] font-medium" onClick={() => onMark(r.employee_id)}>Correct</button></Td>}
            </Tr>
          ))}</Tbody>
        </Table>
      )}
    </div>
  );
}

function Monthly({ month }: { month: string }) {
  const { data, isLoading, isError } = useGetAttendanceSummaryQuery(month);
  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState message="Could not load the summary." />;
  if (!data.data.length) return <EmptyState title="No employees" />;
  return (
    <Table>
      <Thead><tr><Th>Employee</Th><Th>Present</Th><Th>Half</Th><Th>Paid leave</Th><Th>Unpaid</Th><Th>Absent</Th><Th>Late</Th><Th>Hours</Th><Th>OT (h)</Th><Th>Payable</Th><Th>LOP</Th></tr></Thead>
      <Tbody>{data.data.map((r) => (
        <Tr key={r.id}>
          <Td>{r.name}<span className="block text-xs text-[--steel]">{r.employee_code}</span></Td>
          <Td>{r.present}</Td><Td>{r.half_days}</Td><Td>{r.paid_leave}</Td><Td>{r.unpaid_leave}</Td>
          <Td className={r.absent > 0 ? 'text-[--rust] font-medium' : ''}>{r.absent}</Td><Td>{r.late}</Td><Td>{r.worked_hours}</Td><Td>{r.overtime_hours}</Td><Td>{r.payable_days}</Td>
          <Td className={r.lop_days > 0 ? 'text-[--rust] font-medium' : ''}>{r.lop_days}</Td>
        </Tr>
      ))}</Tbody>
    </Table>
  );
}

function MarkModal({ initial, date, onClose }: { initial?: number; date: string; onClose: () => void }) {
  const { data } = useGetEmployeesQuery({ status: 'active', per_page: 200 });
  const [mark, st] = useMarkAttendanceMutation();
  const [f, setF] = useState({ employee_id: initial ? String(initial) : '', date, status: 'present', check_in: '09:30', check_out: '18:30', notes: '' });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const isWork = f.status === 'present' || f.status === 'half_day';
    runWithToast(() => mark({ employee_id: Number(f.employee_id), date: f.date, status: f.status, check_in: isWork ? f.check_in : undefined, check_out: isWork ? f.check_out : undefined, notes: f.notes || undefined }).unwrap(), 'Attendance saved', onClose);
  };
  return (
    <Modal open onClose={onClose} title="Mark / correct attendance">
      <form onSubmit={submit} className="space-y-3">
        <Field label="Employee"><Select required value={f.employee_id} onChange={set('employee_id')}><option value="">Select…</option>{data?.data.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.employee_code})</option>)}</Select></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date"><Input type="date" required value={f.date} max={today()} onChange={set('date')} /></Field>
          <Field label="Status"><Select value={f.status} onChange={set('status')}><option value="present">Present</option><option value="half_day">Half day</option><option value="absent">Absent</option><option value="on_leave">On leave</option></Select></Field>
        </div>
        {(f.status === 'present' || f.status === 'half_day') && <div className="grid grid-cols-2 gap-3"><Field label="In"><Input type="time" value={f.check_in} onChange={set('check_in')} /></Field><Field label="Out"><Input type="time" value={f.check_out} onChange={set('check_out')} /></Field></div>}
        <Field label="Reason / note"><Textarea rows={2} value={f.notes} onChange={set('notes')} placeholder="Forgot to check in, site had no network…" /></Field>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={st.isLoading}>Save</Button></div>
      </form>
    </Modal>
  );
}
