import { useState } from 'react';
import { useGetUtilizationQuery } from '../api/equipmentOpsApi';
import { Badge, ErrorState, Field, Input, LoadingState, StatCard, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import { formatMoney, formatQty } from '../../shared/utils/format';

export function UtilizationPanel() {
  const [range, setRange] = useState({ from: '', to: '' });
  const { data, isLoading, isError } = useGetUtilizationQuery({ from: range.from || undefined, to: range.to || undefined });

  if (isLoading) return <LoadingState label="Calculating utilization…" />;
  if (isError || !data) return <ErrorState message="Could not load the utilization report." />;

  const rows = data.data;
  const hourRows = rows.filter((r) => r.utilization_percent !== null);
  const avgUtil = hourRows.length ? hourRows.reduce((s, r) => s + Number(r.utilization_percent ?? 0), 0) / hourRows.length : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="From"><Input type="date" value={range.from || data.period.from} onChange={(e) => setRange({ ...range, from: e.target.value })} /></Field>
        <Field label="To"><Input type="date" value={range.to || data.period.to} onChange={(e) => setRange({ ...range, to: e.target.value })} /></Field>
        <p className="text-xs text-[--steel] pb-2">Available time = days × {data.period.shift_hours} h shift, minus breakdown downtime.</p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Avg. utilization (hour-metered)" value={`${avgUtil.toFixed(1)}%`} tone={avgUtil < 50 ? 'amber' : 'green'} />
        <StatCard label="Fuel cost" value={formatMoney(rows.reduce((s, r) => s + r.fuel_cost, 0))} tone="navy" />
        <StatCard label="Maintenance cost" value={formatMoney(rows.reduce((s, r) => s + r.maintenance_cost, 0))} tone="amber" />
        <StatCard label="Breakdown hours" value={formatQty(rows.reduce((s, r) => s + r.breakdown_hours, 0))} tone="rust" />
      </div>
      <Table>
        <Thead><tr><Th>Machine</Th><Th>Worked</Th><Th>Idle h</Th><Th>Utilization</Th><Th>Breakdown h</Th><Th>Fuel</Th><Th>Fuel / unit</Th><Th>Maintenance</Th><Th>Operating cost</Th><Th>Cost / unit</Th></tr></Thead>
        <Tbody>
          {rows.map((r) => (
            <Tr key={r.equipment_id}>
              <Td><span className="font-mono text-xs text-[--steel] mr-2">{r.code}</span>{r.name}</Td>
              <Td className="font-mono">{formatQty(r.worked)} {r.meter_unit === 'hours' ? 'h' : 'km'}</Td>
              <Td>{formatQty(r.idle_hours)}</Td>
              <Td>{r.utilization_percent === null ? '—' : <Badge tone={r.utilization_percent >= 60 ? 'green' : r.utilization_percent >= 30 ? 'amber' : 'rust'}>{r.utilization_percent}%</Badge>}</Td>
              <Td>{formatQty(r.breakdown_hours)}</Td>
              <Td>{formatQty(r.fuel_quantity)} L · {formatMoney(r.fuel_cost)}</Td>
              <Td>{r.fuel_per_unit === null ? '—' : `${r.fuel_per_unit} L/${r.meter_unit === 'hours' ? 'h' : 'km'}`}</Td>
              <Td>{formatMoney(r.maintenance_cost)} ({r.maintenance_jobs})</Td>
              <Td>{formatMoney(r.operating_cost)}</Td>
              <Td>{r.cost_per_unit === null ? '—' : `${formatMoney(r.cost_per_unit)}/${r.meter_unit === 'hours' ? 'h' : 'km'}`}</Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
    </div>
  );
}
