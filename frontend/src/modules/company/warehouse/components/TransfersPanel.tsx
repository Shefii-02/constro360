import { useState, type FormEvent } from 'react';
import { toast } from 'react-toastify';
import { useGetTransfersQuery, useRequestTransferMutation, useTransferActionMutation } from '../api/warehouseApi';
import type { Transfer } from '../types/warehouse.types';
import { Button, EmptyState, ErrorState, Field, Input, LoadingState, Select, StatusBadge, Table, Tbody, Td, Textarea, Th, Thead, Tr } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { formatMoney, formatQty, humanize } from '../../shared/utils/format';
import { rtkErrorMessage } from '../../shared/utils/rtkError';
import { useWarehousePermissions } from '../hooks/useWarehousePermissions';
import { ApprovalProgress, isInApproval } from '../../shared/components/ApprovalProgress';
import { BinSelect, LineItemsEditor, newLine, toPayload, WarehouseSelect, type EditableLine } from './pickers';

const STATUSES = ['requested', 'approved', 'in_transit', 'received', 'rejected', 'cancelled'];

function NewTransferModal({ open, onClose, warehouseId }: { open: boolean; onClose: () => void; warehouseId?: number }) {
  const [request, { isLoading }] = useRequestTransferMutation();
  const [from, setFrom] = useState(warehouseId);
  const [to, setTo] = useState<number>();
  const [neededBy, setNeededBy] = useState('');
  const [remarks, setRemarks] = useState('');
  const [lines, setLines] = useState<EditableLine[]>([newLine()]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const items = toPayload(lines).map(({ material_id, quantity }) => ({ material_id, quantity }));
    if (!from || !to || !items.length) return toast.error('Choose both warehouses and at least one material.');
    try {
      const { data } = await request({ from_warehouse_id: from, to_warehouse_id: to, needed_by: neededBy || undefined, remarks: remarks || undefined, items }).unwrap();
      toast.success(`Transfer ${data.transfer_no} requested`);
      setLines([newLine()]);
      onClose();
    } catch (err) {
      toast.error(rtkErrorMessage(err));
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Request inter-warehouse transfer" width="max-w-3xl">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <Field label="From"><WarehouseSelect required value={from} onChange={setFrom} exclude={to} /></Field>
          <Field label="To"><WarehouseSelect required value={to} onChange={setTo} exclude={from} /></Field>
          <Field label="Needed by"><Input type="date" value={neededBy} onChange={(e) => setNeededBy(e.target.value)} /></Field>
        </div>
        <Field label="Materials"><LineItemsEditor lines={lines} onChange={setLines} /></Field>
        <Field label="Remarks"><Textarea rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} /></Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={isLoading}>Request transfer</Button>
        </div>
      </form>
    </Modal>
  );
}

function TransferDetail({ transfer, onClose }: { transfer: Transfer; onClose: () => void }) {
  const perms = useWarehousePermissions();
  const [act, { isLoading }] = useTransferActionMutation();
  const [vehicle, setVehicle] = useState(transfer.vehicle_no ?? '');
  const [reason, setReason] = useState('');
  const [binId, setBinId] = useState<number | null>(null);
  const [received, setReceived] = useState<Record<number, number>>(
    Object.fromEntries(transfer.items.map((i) => [i.id, i.quantity])),
  );

  const doAction = async (action: 'approve' | 'reject' | 'dispatch' | 'receive' | 'cancel', body?: Record<string, unknown>) => {
    try {
      await act({ id: transfer.id, action, body }).unwrap();
      toast.success(`Transfer ${{ approve: 'approved', reject: 'rejected', dispatch: 'dispatched', receive: 'received', cancel: 'cancelled' }[action]}`);
      onClose();
    } catch (err) {
      toast.error(rtkErrorMessage(err));
    }
  };

  const s = transfer.status;
  const value = transfer.items.reduce((sum, i) => sum + i.quantity * i.unit_cost, 0);

  return (
    <Modal open onClose={onClose} title={`${transfer.transfer_no} · ${transfer.from_warehouse.code} → ${transfer.to_warehouse.code}`} width="max-w-3xl">
      <div className="space-y-4 text-sm">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={s} />
          <ApprovalProgress approval={transfer.approval} />
          <span className="text-[--steel]">Requested by {transfer.requester?.name ?? '—'} on {new Date(transfer.created_at).toLocaleDateString()}</span>
          {transfer.approver && <span className="text-[--steel]">· {s === 'rejected' ? 'Rejected' : 'Approved'} by {transfer.approver.name}</span>}
          {transfer.vehicle_no && <span className="text-[--steel]">· Vehicle {transfer.vehicle_no}</span>}
        </div>
        <Table>
          <Thead><tr><Th>Material</Th><Th>Quantity</Th><Th>Received</Th>{value > 0 && <Th>Value</Th>}</tr></Thead>
          <Tbody>
            {transfer.items.map((i) => (
              <Tr key={i.id}>
                <Td>{i.material.name}</Td>
                <Td>{formatQty(i.quantity)} {i.material.unit}</Td>
                <Td>
                  {s === 'in_transit' && perms.canRequestTransfer ? (
                    <Input type="number" step="0.001" min={0} max={i.quantity} value={received[i.id] ?? ''} onChange={(e) => setReceived({ ...received, [i.id]: Number(e.target.value) })} />
                  ) : i.received_quantity === null ? '—' : (
                    <span className={i.received_quantity < i.quantity ? 'text-[--rust]' : ''}>{formatQty(i.received_quantity)}</span>
                  )}
                </Td>
                {value > 0 && <Td>{formatMoney(i.quantity * i.unit_cost)}</Td>}
              </Tr>
            ))}
          </Tbody>
        </Table>
        {transfer.remarks && <p className="whitespace-pre-wrap bg-[--paper] rounded-lg p-3">{transfer.remarks}</p>}

        <div className="flex flex-wrap items-end justify-end gap-2 border-t border-[--line] pt-4">
          {s === 'requested' && isInApproval(transfer.approval) && (
            <p className="flex-1 text-[--steel]">Waiting on the approval workflow — approvers decide from the Approvals inbox.</p>
          )}
          {s === 'requested' && perms.canApproveTransfer && !isInApproval(transfer.approval) && (
            <>
              <div className="flex-1 min-w-48"><Input placeholder="Rejection reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} /></div>
              <Button variant="danger" disabled={isLoading} onClick={() => doAction('reject', { reason: reason || undefined })}>Reject</Button>
              <Button disabled={isLoading} onClick={() => doAction('approve')}>Approve</Button>
            </>
          )}
          {s === 'approved' && perms.canRequestTransfer && (
            <>
              <div className="w-48"><Input placeholder="Vehicle no." value={vehicle} onChange={(e) => setVehicle(e.target.value)} /></div>
              <Button disabled={isLoading} onClick={() => doAction('dispatch', { vehicle_no: vehicle || undefined })}>Dispatch</Button>
            </>
          )}
          {s === 'in_transit' && perms.canRequestTransfer && (
            <>
              <div className="w-48"><BinSelect warehouseId={transfer.to_warehouse_id} value={binId} onChange={setBinId} /></div>
              <Button disabled={isLoading} onClick={() => doAction('receive', { received, bin_id: binId })}>Confirm receipt</Button>
            </>
          )}
          {(s === 'requested' || s === 'approved') && perms.canRequestTransfer && (
            <Button variant="secondary" disabled={isLoading} onClick={() => doAction('cancel')}>Cancel transfer</Button>
          )}
        </div>
      </div>
    </Modal>
  );
}

export function TransfersPanel({ warehouseId }: { warehouseId?: number }) {
  const { canRequestTransfer } = useWarehousePermissions();
  const [status, setStatus] = useState('');
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Transfer | null>(null);
  const { data, isLoading, isError } = useGetTransfersQuery({ warehouse_id: warehouseId, status: status || undefined });

  return (
    <div className="space-y-4">
      <div className="flex justify-between gap-2">
        <Select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
        </Select>
        {canRequestTransfer && <Button onClick={() => setOpen(true)}>+ New transfer</Button>}
      </div>
      {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load transfers." /> : !data?.data.length ? (
        <EmptyState title="No transfers" hint="Move stock between central, regional and site warehouses." />
      ) : (
        <Table>
          <Thead><tr><Th>No.</Th><Th>From</Th><Th>To</Th><Th>Lines</Th><Th>Needed by</Th><Th>Requested</Th><Th>Status</Th></tr></Thead>
          <Tbody>
            {data.data.map((t) => (
              <Tr key={t.id} onClick={() => setSelected(t)}>
                <Td className="font-mono">{t.transfer_no}</Td>
                <Td>{t.from_warehouse.code}</Td>
                <Td>{t.to_warehouse.code}</Td>
                <Td>{t.items.length}</Td>
                <Td>{t.needed_by ?? '—'}</Td>
                <Td>{new Date(t.created_at).toLocaleDateString()}</Td>
                <Td><div className="flex flex-col gap-1 items-start"><StatusBadge status={t.status} /><ApprovalProgress approval={t.approval} /></div></Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      )}
      <NewTransferModal open={open} onClose={() => setOpen(false)} warehouseId={warehouseId} />
      {selected && <TransferDetail key={selected.id} transfer={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
