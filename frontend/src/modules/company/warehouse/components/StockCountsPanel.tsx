import { useState } from 'react';
import { toast } from 'react-toastify';
import { useGetStockCountQuery, useGetStockCountsQuery, usePostStockCountMutation, useRecordStockCountMutation, useStartStockCountMutation } from '../api/warehouseApi';
import { Button, EmptyState, ErrorState, Field, Input, LoadingState, StatusBadge, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { formatQty, today } from '../../shared/utils/format';
import { rtkErrorMessage } from '../../shared/utils/rtkError';
import { useWarehousePermissions } from '../hooks/useWarehousePermissions';
import { WarehouseSelect } from './pickers';

function CountSheet({ id, onClose }: { id: number; onClose: () => void }) {
  const { canCount, canPostCount } = useWarehousePermissions();
  const { data, isLoading } = useGetStockCountQuery(id);
  const [record, rec] = useRecordStockCountMutation();
  const [post, pst] = usePostStockCountMutation();
  const [counted, setCounted] = useState<Record<number, number>>({});
  const count = data?.data;
  const draft = count?.status === 'draft';

  const save = async (andPost: boolean) => {
    try {
      if (Object.keys(counted).length) await record({ id, counted }).unwrap();
      if (andPost) await post(id).unwrap();
      toast.success(andPost ? 'Stock count posted — variances adjusted' : 'Counts saved');
      if (andPost) onClose();
    } catch (err) {
      toast.error(rtkErrorMessage(err));
    }
  };

  return (
    <Modal open onClose={onClose} title={count ? `Stock count · ${count.warehouse?.name} · ${count.count_date}` : 'Stock count'} width="max-w-3xl">
      {isLoading || !count ? <LoadingState /> : !count.items?.length ? (
        <EmptyState title="Nothing to count" hint="This warehouse had no stock when the count started." />
      ) : (
        <div className="space-y-4">
          <Table>
            <Thead><tr><Th>Material</Th><Th>System</Th><Th>Counted</Th><Th>Variance</Th></tr></Thead>
            <Tbody>
              {count.items.map((i) => {
                const c = counted[i.id] ?? i.counted_quantity;
                const v = Math.round((c - i.system_quantity) * 1000) / 1000;
                return (
                  <Tr key={i.id}>
                    <Td>{i.material.name}{i.bin_id ? <span className="text-[--steel]"> · bin #{i.bin_id}</span> : null}</Td>
                    <Td>{formatQty(i.system_quantity)} {i.material.unit}</Td>
                    <Td>
                      {draft && canCount ? (
                        <Input type="number" step="0.001" min={0} value={c} onChange={(e) => setCounted({ ...counted, [i.id]: Number(e.target.value) })} />
                      ) : formatQty(i.counted_quantity)}
                    </Td>
                    <Td className={v < 0 ? 'text-[--rust]' : v > 0 ? 'text-[--green]' : 'text-[--steel]'}>{v > 0 ? '+' : ''}{formatQty(v)}</Td>
                  </Tr>
                );
              })}
            </Tbody>
          </Table>
          {draft && (
            <div className="flex justify-end gap-2">
              {canCount && <Button variant="secondary" disabled={rec.isLoading} onClick={() => save(false)}>Save counts</Button>}
              {canPostCount && <Button disabled={pst.isLoading || rec.isLoading} onClick={() => save(true)}>Post & reconcile</Button>}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

export function StockCountsPanel({ warehouseId }: { warehouseId?: number }) {
  const { canCount } = useWarehousePermissions();
  const { data, isLoading, isError } = useGetStockCountsQuery(warehouseId ? { warehouse_id: warehouseId } : undefined);
  const [start, { isLoading: starting }] = useStartStockCountMutation();
  const [newOpen, setNewOpen] = useState(false);
  const [wid, setWid] = useState(warehouseId);
  const [date, setDate] = useState(today());
  const [openId, setOpenId] = useState<number | null>(null);

  const begin = async () => {
    if (!wid) return toast.error('Pick a warehouse.');
    try {
      const { data: c } = await start({ warehouse_id: wid, count_date: date }).unwrap();
      setNewOpen(false);
      setOpenId(c.id);
    } catch (err) {
      toast.error(rtkErrorMessage(err));
    }
  };

  return (
    <div className="space-y-4">
      {canCount && <div className="flex justify-end"><Button onClick={() => setNewOpen(true)}>+ Start stock count</Button></div>}
      {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load stock counts." /> : !data?.data.length ? (
        <EmptyState title="No stock counts yet" hint="Physically verify stock and reconcile differences with the system." />
      ) : (
        <Table>
          <Thead><tr><Th>Date</Th><Th>Warehouse</Th><Th>Lines</Th><Th>Counted by</Th><Th>Status</Th></tr></Thead>
          <Tbody>
            {data.data.map((c) => (
              <Tr key={c.id} onClick={() => setOpenId(c.id)}>
                <Td>{c.count_date}</Td>
                <Td>{c.warehouse?.name}</Td>
                <Td>{c.items_count}</Td>
                <Td>{c.counter?.name ?? '—'}</Td>
                <Td><StatusBadge status={c.status === 'posted' ? 'completed' : 'draft'} /></Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      )}
      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="Start stock count">
        <div className="space-y-4">
          <Field label="Warehouse"><WarehouseSelect required value={wid} onChange={setWid} /></Field>
          <Field label="Count date"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <p className="text-xs text-[--steel]">The system snapshots current quantities; enter what you physically count, then post to reconcile.</p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setNewOpen(false)}>Cancel</Button>
            <Button disabled={starting} onClick={begin}>Start</Button>
          </div>
        </div>
      </Modal>
      {openId && <CountSheet key={openId} id={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}
