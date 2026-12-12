import { useState, type FormEvent } from 'react';
import { toast } from 'react-toastify';
import { useAdjustStockMutation, useDispatchGoodsMutation, useGetStockQuery, useReceiveGoodsMutation, useReserveStockMutation } from '../api/warehouseApi';
import type { StockRow } from '../types/warehouse.types';
import { Button, EmptyState, ErrorState, Field, Input, LoadingState, Table, Tbody, Td, Textarea, Th, Thead, Tr } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { formatMoney, formatQty, today } from '../../shared/utils/format';
import { rtkErrorMessage } from '../../shared/utils/rtkError';
import { ProjectSelect } from '../../shared/components/ProjectSelect';
import { useWarehousePermissions } from '../hooks/useWarehousePermissions';
import { BinSelect, LineItemsEditor, newLine, toPayload, WarehouseSelect, type EditableLine } from './pickers';

async function run(fn: () => Promise<unknown>, msg: string, done: () => void) {
  try {
    await fn();
    toast.success(msg);
    done();
  } catch (err) {
    toast.error(rtkErrorMessage(err));
  }
}

function MovementModal({ mode, open, onClose, warehouseId }: { mode: 'receive' | 'dispatch'; open: boolean; onClose: () => void; warehouseId?: number }) {
  const [receive, r] = useReceiveGoodsMutation();
  const [dispatch, d] = useDispatchGoodsMutation();
  const [wid, setWid] = useState(warehouseId);
  const [projectId, setProjectId] = useState<number>();
  const [remarks, setRemarks] = useState('');
  const [lines, setLines] = useState<EditableLine[]>([newLine()]);
  const isReceive = mode === 'receive';

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const items = toPayload(lines);
    if (!wid || !items.length) return toast.error('Pick a warehouse and at least one material with a quantity.');
    run(
      () => (isReceive
        ? receive({ warehouse_id: wid, items, remarks: remarks || undefined }).unwrap()
        : dispatch({ warehouse_id: wid, project_id: projectId, items, remarks: remarks || undefined }).unwrap()),
      isReceive ? 'Goods received' : 'Goods dispatched',
      () => { setLines([newLine()]); setRemarks(''); onClose(); },
    );
  };

  return (
    <Modal open={open} onClose={onClose} title={isReceive ? 'Goods receiving (inward)' : 'Goods dispatch (outward)'} width="max-w-3xl">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Warehouse"><WarehouseSelect required value={wid} onChange={setWid} /></Field>
          {!isReceive && <Field label="Issue to project"><ProjectSelect allowAll value={projectId} onChange={setProjectId} /></Field>}
        </div>
        <Field label="Materials">
          <LineItemsEditor lines={lines} onChange={setLines} withCost={isReceive} withBin warehouseId={wid} />
        </Field>
        <Field label={isReceive ? 'Remarks (supplier, GRN, challan no.)' : 'Remarks'}>
          <Textarea rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={r.isLoading || d.isLoading}>{isReceive ? 'Receive' : 'Dispatch'}</Button>
        </div>
      </form>
    </Modal>
  );
}

function ReserveModal({ row, onClose }: { row: StockRow | null; onClose: () => void }) {
  const [reserve, { isLoading }] = useReserveStockMutation();
  const [form, setForm] = useState({ quantity: 0, project_id: undefined as number | undefined, needed_by: '', remarks: '' });
  if (!row) return null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(
      () => reserve({
        warehouse_id: row.warehouse.id,
        material_id: row.material.id,
        quantity: form.quantity,
        project_id: form.project_id,
        needed_by: form.needed_by || undefined,
        remarks: form.remarks || undefined,
      }).unwrap(),
      'Stock reserved',
      onClose,
    );
  };

  return (
    <Modal open onClose={onClose} title={`Reserve ${row.material.name}`}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-[--steel]">{formatQty(row.available)} {row.material.unit} available at {row.warehouse.name}.</p>
        <Field label="Project"><ProjectSelect allowAll value={form.project_id} onChange={(id) => setForm({ ...form, project_id: id })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={`Quantity (${row.material.unit})`}>
            <Input type="number" step="0.001" min={0.001} max={row.available} required value={form.quantity || ''} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} />
          </Field>
          <Field label="Needed by"><Input type="date" min={today()} value={form.needed_by} onChange={(e) => setForm({ ...form, needed_by: e.target.value })} /></Field>
        </div>
        <Field label="Remarks"><Input value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} /></Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={isLoading}>Reserve</Button>
        </div>
      </form>
    </Modal>
  );
}

function AdjustModal({ row, onClose }: { row: StockRow | null; onClose: () => void }) {
  const [adjust, { isLoading }] = useAdjustStockMutation();
  const [form, setForm] = useState({ quantity: 0, bin_id: null as number | null, reason: '' });
  if (!row) return null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(
      () => adjust({ warehouse_id: row.warehouse.id, material_id: row.material.id, bin_id: form.bin_id, quantity: form.quantity, reason: form.reason }).unwrap(),
      'Stock adjusted',
      onClose,
    );
  };

  return (
    <Modal open onClose={onClose} title={`Adjust ${row.material.name}`}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-[--steel]">Use a negative quantity for damage, theft or write-off; positive for found stock.</p>
        <div className="grid grid-cols-2 gap-3">
          <Field label={`Change (${row.material.unit})`}>
            <Input type="number" step="0.001" required value={form.quantity || ''} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} />
          </Field>
          <Field label="Bin"><BinSelect warehouseId={row.warehouse.id} value={form.bin_id} onChange={(bin_id) => setForm({ ...form, bin_id })} /></Field>
        </div>
        <Field label="Reason"><Textarea required rows={2} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={isLoading}>Post adjustment</Button>
        </div>
      </form>
    </Modal>
  );
}

export function StockPanel({ warehouseId }: { warehouseId?: number }) {
  const { canOperate, canAdjust } = useWarehousePermissions();
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState<'receive' | 'dispatch' | null>(null);
  const [reserveRow, setReserveRow] = useState<StockRow | null>(null);
  const [adjustRow, setAdjustRow] = useState<StockRow | null>(null);
  const { data, isLoading, isError } = useGetStockQuery({ warehouse_id: warehouseId, search: search || undefined });
  const total = data?.data.reduce((s, r) => s + r.value, 0) ?? 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 justify-between items-center">
        <div className="flex items-center gap-3">
          <Input placeholder="Search material…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <span className="text-sm text-[--steel] whitespace-nowrap">Value: <strong className="text-[--ink]">{formatMoney(total)}</strong></span>
        </div>
        {canOperate && (
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setMode('dispatch')}>Dispatch</Button>
            <Button onClick={() => setMode('receive')}>+ Receive goods</Button>
          </div>
        )}
      </div>

      {isLoading ? <LoadingState label="Loading stock…" /> : isError ? <ErrorState message="Could not load stock." /> : !data?.data.length ? (
        <EmptyState title="No stock on hand" hint="Receive goods into a warehouse to start tracking stock." />
      ) : (
        <Table>
          <Thead><tr><Th>Material</Th>{!warehouseId && <Th>Warehouse</Th>}<Th>On hand</Th><Th>Reserved</Th><Th>Available</Th><Th>Avg cost</Th><Th>Value</Th><Th>Bins</Th><Th /></tr></Thead>
          <Tbody>
            {data.data.map((r) => {
              const low = r.material.reorder_level !== undefined && Number(r.material.reorder_level) > 0 && r.available <= Number(r.material.reorder_level);
              return (
                <Tr key={`${r.warehouse.id}-${r.material.id}`}>
                  <Td><span className="font-mono text-xs text-[--steel] mr-2">{r.material.code}</span>{r.material.name}</Td>
                  {!warehouseId && <Td>{r.warehouse.code}</Td>}
                  <Td>{formatQty(r.on_hand)} {r.material.unit}</Td>
                  <Td>{r.reserved ? formatQty(r.reserved) : '—'}</Td>
                  <Td className={low ? 'text-[--rust] font-medium' : ''}>{formatQty(r.available)}</Td>
                  <Td>{formatMoney(r.avg_unit_cost)}</Td>
                  <Td>{formatMoney(r.value)}</Td>
                  <Td className="text-xs">{r.bins.map((b) => `${b.bin ?? 'floor'}: ${formatQty(b.quantity)}`).join(', ')}</Td>
                  <Td className="whitespace-nowrap text-right">
                    {canOperate && r.available > 0 && <Button variant="ghost" onClick={() => setReserveRow(r)}>Reserve</Button>}
                    {canAdjust && <Button variant="ghost" onClick={() => setAdjustRow(r)}>Adjust</Button>}
                  </Td>
                </Tr>
              );
            })}
          </Tbody>
        </Table>
      )}

      {mode && <MovementModal key={mode} mode={mode} open onClose={() => setMode(null)} warehouseId={warehouseId} />}
      <ReserveModal key={`r${reserveRow?.material.id}-${reserveRow?.warehouse.id}`} row={reserveRow} onClose={() => setReserveRow(null)} />
      <AdjustModal key={`a${adjustRow?.material.id}-${adjustRow?.warehouse.id}`} row={adjustRow} onClose={() => setAdjustRow(null)} />
    </div>
  );
}
