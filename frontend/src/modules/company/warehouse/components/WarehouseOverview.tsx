import { useGetAgingQuery, useGetKpisQuery, useGetReorderAlertsQuery } from '../api/warehouseApi';
import { Badge, Card, CardHeader, EmptyState, ErrorState, LoadingState, StatCard, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import { formatMoney, formatQty, humanize } from '../../shared/utils/format';

const AGE_LABELS: Record<string, string> = { '0_30': '0–30 days', '31_60': '31–60 days', '61_90': '61–90 days', '90_plus': '90+ days' };

export function WarehouseOverview({ warehouseId }: { warehouseId?: number }) {
  const kpis = useGetKpisQuery(warehouseId ? { warehouse_id: warehouseId } : undefined);
  const alerts = useGetReorderAlertsQuery();
  const aging = useGetAgingQuery(warehouseId ? { warehouse_id: warehouseId } : undefined);

  if (kpis.isLoading) return <LoadingState label="Loading warehouse KPIs…" />;
  if (kpis.isError) return <ErrorState message="Could not load warehouse KPIs." />;

  const rows = kpis.data?.data ?? [];
  const totalValue = rows.reduce((s, r) => s + r.stock_value, 0);
  const openTransfers = new Set(rows.filter((r) => r.open_transfers > 0).map((r) => r.warehouse_id)).size;
  const ageMax = Math.max(1, ...Object.values(aging.data?.data.value_by_age ?? {}));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Stock value" value={formatMoney(totalValue)} tone="navy" />
        <StatCard label="Active warehouses" value={rows.length} tone="navy" />
        <StatCard label="Reorder alerts" value={alerts.data?.data.length ?? '—'} tone={alerts.data?.data.length ? 'rust' : 'green'} />
        <StatCard label="Warehouses with open transfers" value={openTransfers} tone="amber" />
      </div>

      <Card padded={false}>
        <div className="p-5 pb-0"><CardHeader title="Warehouse KPIs" meta="Throughput over the last 30 days" /></div>
        {rows.length === 0 ? (
          <div className="p-5"><EmptyState title="No warehouses yet" hint="Create a central warehouse in the Structure tab." /></div>
        ) : (
          <Table>
            <Thead><tr><Th>Warehouse</Th><Th>Type</Th><Th>Value</Th><Th>SKUs</Th><Th>Bin utilization</Th><Th>In / out (30d)</Th><Th>Open transfers</Th></tr></Thead>
            <Tbody>
              {rows.map((r) => (
                <Tr key={r.warehouse_id}>
                  <Td><span className="font-mono text-xs text-[--steel] mr-2">{r.code}</span>{r.name}</Td>
                  <Td className="capitalize">{humanize(r.type)}</Td>
                  <Td>{formatMoney(r.stock_value)}</Td>
                  <Td>{r.sku_count}</Td>
                  <Td>
                    {r.utilization_percent === null ? '—' : (
                      <div className="flex items-center gap-2">
                        <div className="w-24 h-1.5 rounded-full bg-[--paper]">
                          <div className={`h-1.5 rounded-full ${r.utilization_percent > 90 ? 'bg-[--rust]' : 'bg-[--navy]'}`} style={{ width: `${Math.min(100, r.utilization_percent)}%` }} />
                        </div>
                        <span className="font-mono text-xs">{r.utilization_percent}%</span>
                      </div>
                    )}
                  </Td>
                  <Td className="font-mono text-xs">{formatQty(r.inbound_30d)} / {formatQty(r.outbound_30d)}</Td>
                  <Td>{r.open_transfers || '—'}</Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        )}
      </Card>

      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader title="Reorder alerts" meta="Total stock across all warehouses ≤ reorder level" />
          {!alerts.data?.data.length ? (
            <p className="text-sm text-[--steel]">All materials are above their reorder levels.</p>
          ) : (
            <ul className="divide-y divide-[--line] text-sm">
              {alerts.data.data.map((a) => (
                <li key={a.material_id} className="py-2 flex justify-between gap-3">
                  <span><span className="font-mono text-xs text-[--steel] mr-2">{a.code}</span>{a.name}</span>
                  <span className="whitespace-nowrap">
                    {formatQty(Number(a.on_hand))} / {formatQty(Number(a.reorder_level))} {a.unit}{' '}
                    <Badge tone="rust">short {formatQty(a.shortfall)}</Badge>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader title="Stock aging" meta="Value by days since last movement" />
          <ul className="space-y-2.5">
            {Object.entries(aging.data?.data.value_by_age ?? {}).map(([k, v]) => (
              <li key={k}>
                <div className="flex justify-between text-[13px] mb-1"><span>{AGE_LABELS[k]}</span><span className="font-mono text-[--steel]">{formatMoney(v)}</span></div>
                <div className="h-1.5 rounded-full bg-[--paper]">
                  <div className={`h-1.5 rounded-full ${k === '90_plus' ? 'bg-[--rust]' : 'bg-[--navy]'}`} style={{ width: `${(v / ageMax) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
          {!!aging.data?.data.slow_moving.length && (
            <p className="text-xs text-[--rust] mt-3">{aging.data.data.slow_moving.length} slow-moving line(s) with no movement in 90+ days.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
