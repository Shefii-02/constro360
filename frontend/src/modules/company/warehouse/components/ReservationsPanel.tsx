import { useState } from 'react';
import { toast } from 'react-toastify';
import { useFulfilReservationMutation, useGetReservationsQuery, useReleaseReservationMutation } from '../api/warehouseApi';
import { Button, EmptyState, ErrorState, LoadingState, Select, StatusBadge, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import { formatQty } from '../../shared/utils/format';
import { rtkErrorMessage } from '../../shared/utils/rtkError';
import { useWarehousePermissions } from '../hooks/useWarehousePermissions';

export function ReservationsPanel({ warehouseId }: { warehouseId?: number }) {
  const { canOperate } = useWarehousePermissions();
  const [status, setStatus] = useState('active');
  const { data, isLoading, isError } = useGetReservationsQuery({ warehouse_id: warehouseId, status });
  const [release] = useReleaseReservationMutation();
  const [fulfil] = useFulfilReservationMutation();

  const act = async (fn: () => Promise<unknown>, msg: string) => {
    try {
      await fn();
      toast.success(msg);
    } catch (err) {
      toast.error(rtkErrorMessage(err));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="active">Active</option>
          <option value="fulfilled">Fulfilled</option>
          <option value="released">Released</option>
          <option value="all">All</option>
        </Select>
        <p className="text-xs text-[--steel]">Reserve stock from the Stock tab. Reserved stock can't be dispatched or transferred.</p>
      </div>
      {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load reservations." /> : !data?.data.length ? (
        <EmptyState title="No reservations" />
      ) : (
        <Table>
          <Thead><tr><Th>Material</Th><Th>Warehouse</Th><Th>Project</Th><Th>Quantity</Th><Th>Needed by</Th><Th>Status</Th><Th /></tr></Thead>
          <Tbody>
            {data.data.map((r) => (
              <Tr key={r.id}>
                <Td>{r.material.name}</Td>
                <Td>{r.warehouse.code}</Td>
                <Td>{r.project?.name ?? '—'}</Td>
                <Td>{formatQty(r.quantity)} {r.material.unit}</Td>
                <Td>{r.needed_by ?? '—'}</Td>
                <Td><StatusBadge status={r.status} /></Td>
                <Td className="text-right whitespace-nowrap">
                  {canOperate && r.status === 'active' && (
                    <>
                      <Button variant="ghost" onClick={() => act(() => fulfil(r.id).unwrap(), 'Issued to project')}>Issue</Button>
                      <Button variant="danger" onClick={() => act(() => release(r.id).unwrap(), 'Reservation released')}>Release</Button>
                    </>
                  )}
                </Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      )}
    </div>
  );
}
