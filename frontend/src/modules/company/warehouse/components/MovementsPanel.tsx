import { useState } from 'react';
import { useGetMovementsQuery } from '../api/warehouseApi';
import { Button, EmptyState, ErrorState, LoadingState, Select, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import { formatMoney, formatQty, humanize } from '../../shared/utils/format';

const TYPES = ['receipt', 'dispatch', 'transfer_in', 'transfer_out', 'adjustment'];

export function MovementsPanel({ warehouseId }: { warehouseId?: number }) {
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, isFetching } = useGetMovementsQuery({ warehouse_id: warehouseId, type: type || undefined, page });
  const last = data?.meta?.last_page ?? 1;

  return (
    <div className="space-y-4">
      <Select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
        <option value="">All movement types</option>
        {TYPES.map((t) => <option key={t} value={t}>{humanize(t)}</option>)}
      </Select>
      {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load movements." /> : !data?.data.length ? (
        <EmptyState title="No stock movements" />
      ) : (
        <>
          <Table>
            <Thead><tr><Th>When</Th><Th>Type</Th><Th>Material</Th>{!warehouseId && <Th>Warehouse</Th>}<Th>Bin</Th><Th>Qty</Th><Th>Balance</Th><Th>Unit cost</Th><Th>By</Th><Th>Remarks</Th></tr></Thead>
            <Tbody>
              {data.data.map((m) => (
                <Tr key={m.id}>
                  <Td className="whitespace-nowrap">{new Date(m.moved_at).toLocaleString()}</Td>
                  <Td className="capitalize">{humanize(m.type)}</Td>
                  <Td>{m.material.name}</Td>
                  {!warehouseId && <Td>{m.warehouse.code}</Td>}
                  <Td>{m.bin?.code ?? '—'}</Td>
                  <Td className={`font-mono ${m.quantity < 0 ? 'text-[--rust]' : 'text-[--green]'}`}>{m.quantity > 0 ? '+' : ''}{formatQty(m.quantity)}</Td>
                  <Td className="font-mono">{formatQty(m.balance_after)}</Td>
                  <Td>{formatMoney(m.unit_cost)}</Td>
                  <Td>{m.mover?.name ?? '—'}</Td>
                  <Td className="text-xs text-[--steel]">{m.remarks ?? (m.reference_type ? `${humanize(m.reference_type)} #${m.reference_id}` : '')}</Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
          {last > 1 && (
            <div className="flex justify-end items-center gap-2 text-sm">
              <Button variant="secondary" disabled={page <= 1 || isFetching} onClick={() => setPage(page - 1)}>Previous</Button>
              <span className="text-[--steel]">Page {page} of {last}</span>
              <Button variant="secondary" disabled={page >= last || isFetching} onClick={() => setPage(page + 1)}>Next</Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
