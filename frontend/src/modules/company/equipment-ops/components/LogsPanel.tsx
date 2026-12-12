import { useState } from 'react';
import { useGetFuelLogsQuery, useGetUsageLogsQuery } from '../api/equipmentOpsApi';
import { Button, EmptyState, ErrorState, LoadingState, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import { formatMoney, formatQty } from '../../shared/utils/format';

function Pager({ page, last, onPage }: { page: number; last: number; onPage: (p: number) => void }) {
  if (last <= 1) return null;
  return (
    <div className="flex justify-end items-center gap-2 text-sm">
      <Button variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</Button>
      <span className="text-[--steel]">Page {page} of {last}</span>
      <Button variant="secondary" disabled={page >= last} onClick={() => onPage(page + 1)}>Next</Button>
    </div>
  );
}

export function UsageLogsPanel() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError } = useGetUsageLogsQuery({ page });
  if (isLoading) return <LoadingState />;
  if (isError) return <ErrorState message="Could not load usage logs." />;
  if (!data?.data.length) return <EmptyState title="No usage logged yet" hint="Log daily hour-meter readings from the Fleet tab." />;

  return (
    <div className="space-y-3">
      <Table>
        <Thead><tr><Th>Date</Th><Th>Machine</Th><Th>Project</Th><Th>Start</Th><Th>End</Th><Th>Worked</Th><Th>Idle h</Th><Th>Operator</Th><Th>Work</Th></tr></Thead>
        <Tbody>
          {data.data.map((l) => (
            <Tr key={l.id}>
              <Td>{l.log_date}</Td>
              <Td>{l.equipment.code}</Td>
              <Td>{l.project?.name ?? '—'}</Td>
              <Td className="font-mono">{formatQty(l.start_meter)}</Td>
              <Td className="font-mono">{formatQty(l.end_meter)}</Td>
              <Td className="font-mono">{formatQty(l.worked)} {l.equipment.meter_unit === 'hours' ? 'h' : 'km'}</Td>
              <Td>{l.idle_hours || '—'}</Td>
              <Td>{l.operator_name ?? '—'}</Td>
              <Td className="text-xs">{l.work_description ?? ''}</Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
      <Pager page={page} last={data.last_page} onPage={setPage} />
    </div>
  );
}

export function FuelLogsPanel() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError } = useGetFuelLogsQuery({ page });
  if (isLoading) return <LoadingState />;
  if (isError) return <ErrorState message="Could not load fuel logs." />;
  if (!data?.data.length) return <EmptyState title="No fuel fills logged" hint="Log fuel from the Fleet tab." />;
  const total = data.data.reduce((s, l) => s + l.amount, 0);

  return (
    <div className="space-y-3">
      <p className="text-sm text-[--steel]">This page: <strong className="text-[--ink]">{formatMoney(total)}</strong></p>
      <Table>
        <Thead><tr><Th>Date</Th><Th>Machine</Th><Th>Project</Th><Th>Quantity</Th><Th>Rate</Th><Th>Amount</Th><Th>Meter</Th><Th>Vendor</Th></tr></Thead>
        <Tbody>
          {data.data.map((l) => (
            <Tr key={l.id}>
              <Td>{l.log_date}</Td>
              <Td>{l.equipment.code}</Td>
              <Td>{l.project?.name ?? '—'}</Td>
              <Td>{formatQty(l.quantity)} L</Td>
              <Td>{formatMoney(l.rate)}</Td>
              <Td>{formatMoney(l.amount)}</Td>
              <Td className="font-mono">{l.meter_reading === null ? '—' : formatQty(l.meter_reading)}</Td>
              <Td>{l.vendor ?? '—'}</Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
      <Pager page={page} last={data.last_page} onPage={setPage} />
    </div>
  );
}
