import { useState, type FormEvent } from 'react';
import { useCreateDelegationMutation, useDeleteDelegationMutation, useGetApprovalMetaQuery, useGetDelegationsQuery } from '../api/approvalApi';
import { Badge, Button, EmptyState, Field, Input, LoadingState, Select, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { today } from '../../shared/utils/format';
import { runWithToast } from '../../finance/components/shared';

export function DelegationsTab() {
  const { data, isLoading } = useGetDelegationsQuery();
  const [del] = useDeleteDelegationMutation();
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><p className="text-sm text-[--steel] max-w-xl">Going on leave? Let someone approve on your behalf for a date range. They’ll see your pending approvals in their inbox while it’s active.</p><Button onClick={() => setOpen(true)}>+ Delegate my approvals</Button></div>
      {isLoading ? <LoadingState /> : !data?.data.length ? <EmptyState title="No delegations" /> : (
        <Table>
          <Thead><tr><Th>From (away)</Th><Th>Delegate</Th><Th>Period</Th><Th>Reason</Th><Th>Status</Th><Th /></tr></Thead>
          <Tbody>{data.data.map((d) => (
            <Tr key={d.id}><Td>{d.user}</Td><Td>{d.delegate}</Td><Td>{d.from_date.slice(0, 10)} → {d.to_date.slice(0, 10)}</Td><Td>{d.reason ?? '—'}</Td>
              <Td>{d.current ? <Badge tone="green">active now</Badge> : d.to_date.slice(0, 10) < today() ? <Badge tone="neutral">ended</Badge> : <Badge tone="amber">scheduled</Badge>}</Td>
              <Td><button className="text-xs text-[--rust] font-medium" onClick={() => { if (confirm('Remove this delegation?')) runWithToast(() => del(d.id).unwrap(), 'Delegation removed'); }}>Remove</button></Td></Tr>
          ))}</Tbody>
        </Table>
      )}
      {open && <DelegateModal onClose={() => setOpen(false)} />}
    </div>
  );
}

function DelegateModal({ onClose }: { onClose: () => void }) {
  const { data: meta } = useGetApprovalMetaQuery();
  const [create, st] = useCreateDelegationMutation();
  const me = (() => { try { return JSON.parse(localStorage.getItem('auth_user') ?? '{}')?.id as number | undefined; } catch { return undefined; } })();
  const [f, setF] = useState({ delegate_user_id: '', from_date: today(), to_date: today(), reason: '' });
  const submit = (e: FormEvent) => { e.preventDefault(); runWithToast(() => create({ delegate_user_id: Number(f.delegate_user_id), from_date: f.from_date, to_date: f.to_date, reason: f.reason || undefined }).unwrap(), 'Delegation saved', onClose); };
  return (
    <Modal open onClose={onClose} title="Delegate my approvals">
      <form onSubmit={submit} className="space-y-3">
        <Field label="Who should approve for you?"><Select required value={f.delegate_user_id} onChange={(e) => setF({ ...f, delegate_user_id: e.target.value })}><option value="">Select…</option>{meta?.data.users.filter((u) => u.id !== me).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select></Field>
        <div className="grid grid-cols-2 gap-3"><Field label="From"><Input type="date" required value={f.from_date} onChange={(e) => setF({ ...f, from_date: e.target.value })} /></Field><Field label="To"><Input type="date" required min={f.from_date} value={f.to_date} onChange={(e) => setF({ ...f, to_date: e.target.value })} /></Field></div>
        <Field label="Reason"><Input value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} placeholder="On leave, site visit…" /></Field>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={st.isLoading}>Save</Button></div>
      </form>
    </Modal>
  );
}
