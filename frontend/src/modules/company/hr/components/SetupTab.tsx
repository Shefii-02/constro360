import { useState, type FormEvent } from 'react';
import { useDeleteLookupMutation, useGetLookupQuery, useSaveLookupMutation, type LookupKind } from '../api/hrApi';
import { Badge, Button, EmptyState, Field, Input, LoadingState, Select, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { runWithToast } from '../../finance/components/shared';

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
interface Col { key: string; label: string; render?: (r: Row) => React.ReactNode }
interface FormField { key: string; label: string; type?: 'text' | 'number' | 'time' | 'date' | 'checkbox' | 'select'; options?: () => { v: string | number; l: string }[]; required?: boolean }

const SECTIONS: { kind: LookupKind; title: string; cols: Col[]; fields: FormField[] }[] = [
  { kind: 'departments', title: 'Departments', cols: [{ key: 'name', label: 'Name' }, { key: 'code', label: 'Code' }, { key: 'employees', label: 'People' }], fields: [{ key: 'name', label: 'Name', required: true }, { key: 'code', label: 'Code', required: true }, { key: 'description', label: 'Description' }] },
  { kind: 'designations', title: 'Designations', cols: [{ key: 'title', label: 'Title' }, { key: 'level', label: 'Level' }], fields: [{ key: 'title', label: 'Title', required: true }, { key: 'department_id', label: 'Department', type: 'select' }, { key: 'level', label: 'Level (1–10)', type: 'number' }] },
  { kind: 'shifts', title: 'Shifts', cols: [{ key: 'name', label: 'Name' }, { key: 'start_time', label: 'Start', render: (r) => String(r.start_time).slice(0, 5) }, { key: 'end_time', label: 'End', render: (r) => String(r.end_time).slice(0, 5) }, { key: 'grace_minutes', label: 'Grace (min)' }, { key: 'min_full_day_minutes', label: 'Full day ≥ (min)' }],
    fields: [{ key: 'name', label: 'Name', required: true }, { key: 'start_time', label: 'Start', type: 'time', required: true }, { key: 'end_time', label: 'End', type: 'time', required: true }, { key: 'grace_minutes', label: 'Late grace (min)', type: 'number' }, { key: 'min_full_day_minutes', label: 'Full-day minutes', type: 'number' }, { key: 'min_half_day_minutes', label: 'Half-day minutes', type: 'number' }] },
  { kind: 'leave-types', title: 'Leave types', cols: [{ key: 'name', label: 'Name' }, { key: 'code', label: 'Code' }, { key: 'annual_quota', label: 'Annual quota' }, { key: 'is_paid', label: 'Paid', render: (r) => (r.is_paid ? <Badge tone="green">paid</Badge> : <Badge tone="neutral">unpaid</Badge>) }, { key: 'carry_forward', label: 'Carry fwd', render: (r) => (r.carry_forward ? 'Yes' : 'No') }],
    fields: [{ key: 'name', label: 'Name', required: true }, { key: 'code', label: 'Code', required: true }, { key: 'annual_quota', label: 'Annual quota (days)', type: 'number' }, { key: 'is_paid', label: 'Paid leave', type: 'checkbox' }, { key: 'carry_forward', label: 'Carry forward', type: 'checkbox' }, { key: 'active', label: 'Active', type: 'checkbox' }] },
  { kind: 'holidays', title: 'Holidays', cols: [{ key: 'holiday_date', label: 'Date', render: (r) => String(r.holiday_date).slice(0, 10) }, { key: 'name', label: 'Holiday' }, { key: 'optional', label: 'Optional', render: (r) => (r.optional ? 'Yes' : '') }],
    fields: [{ key: 'holiday_date', label: 'Date', type: 'date', required: true }, { key: 'name', label: 'Name', required: true }, { key: 'optional', label: 'Optional holiday', type: 'checkbox' }] },
];

export function SetupTab() {
  const [kind, setKind] = useState<LookupKind>('departments');
  const sec = SECTIONS.find((s) => s.kind === kind)!;
  const { data, isLoading } = useGetLookupQuery(kind);
  const depts = useGetLookupQuery('departments').data?.data as Row[] | undefined;
  const [del] = useDeleteLookupMutation();
  const [edit, setEdit] = useState<Row | 'new' | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border border-[--line] overflow-hidden text-xs">{SECTIONS.map((s) => <button key={s.kind} onClick={() => setKind(s.kind)} className={`px-3 py-2 ${kind === s.kind ? 'bg-[--navy] text-white' : 'bg-white text-[--steel]'}`}>{s.title}</button>)}</div>
        <Button className="ml-auto" onClick={() => setEdit('new')}>+ Add</Button>
      </div>
      {isLoading ? <LoadingState /> : !data?.data.length ? <EmptyState title={`No ${sec.title.toLowerCase()}`} /> : (
        <Table>
          <Thead><tr>{sec.cols.map((c) => <Th key={c.key}>{c.label}</Th>)}<Th /></tr></Thead>
          <Tbody>{(data.data as Row[]).map((r) => (
            <Tr key={r.id}>{sec.cols.map((c) => <Td key={c.key}>{c.render ? c.render(r) : String(r[c.key] ?? '—')}</Td>)}
              <Td className="space-x-3 text-xs whitespace-nowrap"><button className="text-[--navy] font-medium" onClick={() => setEdit(r)}>Edit</button>
                <button className="text-[--rust] font-medium" onClick={() => { if (confirm('Delete?')) runWithToast(() => del({ kind, id: r.id }).unwrap(), 'Deleted'); }}>Delete</button></Td></Tr>
          ))}</Tbody>
        </Table>
      )}
      {edit !== null && <LookupModal key={kind + String((edit as Row).id ?? 'new')} sec={sec} row={edit === 'new' ? undefined : edit} depts={depts ?? []} onClose={() => setEdit(null)} />}
    </div>
  );
}

function LookupModal({ sec, row, depts, onClose }: { sec: (typeof SECTIONS)[number]; row?: Row; depts: Row[]; onClose: () => void }) {
  const [save, st] = useSaveLookupMutation();
  const [f, setF] = useState<Row>(() => ({ is_paid: true, active: true, ...(row ?? {}), ...(row?.start_time ? { start_time: String(row.start_time).slice(0, 5), end_time: String(row.end_time).slice(0, 5) } : {}), ...(row?.holiday_date ? { holiday_date: String(row.holiday_date).slice(0, 10) } : {}) }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const data = Object.fromEntries(sec.fields.map((x) => [x.key, x.type === 'checkbox' ? !!f[x.key] : f[x.key] === '' || f[x.key] === undefined ? null : x.type === 'number' || x.key.endsWith('_id') ? Number(f[x.key]) : f[x.key]]));
    runWithToast(() => save({ kind: sec.kind, id: row?.id, data }).unwrap(), 'Saved', onClose);
  };
  return (
    <Modal open onClose={onClose} title={`${row ? 'Edit' : 'Add'} — ${sec.title}`}>
      <form onSubmit={submit} className="space-y-3">
        {sec.fields.map((x) => x.type === 'checkbox' ? (
          <label key={x.key} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!f[x.key]} onChange={(e) => setF({ ...f, [x.key]: e.target.checked })} />{x.label}</label>
        ) : (
          <Field key={x.key} label={x.label}>
            {x.key === 'department_id' ? <Select value={f[x.key] ?? ''} onChange={(e) => setF({ ...f, [x.key]: e.target.value })}><option value="">—</option>{depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</Select>
              : <Input required={x.required} type={x.type ?? 'text'} value={f[x.key] ?? ''} onChange={(e) => setF({ ...f, [x.key]: e.target.value })} />}
          </Field>
        ))}
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={st.isLoading}>Save</Button></div>
      </form>
    </Modal>
  );
}
