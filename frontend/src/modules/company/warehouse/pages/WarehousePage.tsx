import { useState } from 'react';
import { NotAvailableState, PageHeader } from '../../shared/components/ui';
import { useWarehousePermissions } from '../hooks/useWarehousePermissions';
import { MovementsPanel } from '../components/MovementsPanel';
import { WarehouseSelect } from '../components/pickers';
import { ReservationsPanel } from '../components/ReservationsPanel';
import { StockCountsPanel } from '../components/StockCountsPanel';
import { StockPanel } from '../components/StockPanel';
import { StructurePanel } from '../components/StructurePanel';
import { TransfersPanel } from '../components/TransfersPanel';
import { WarehouseOverview } from '../components/WarehouseOverview';

type Tab = 'overview' | 'stock' | 'transfers' | 'reservations' | 'counts' | 'movements' | 'structure';

export function WarehousePage() {
  const p = useWarehousePermissions();
  const [tab, setTab] = useState<Tab>('overview');
  const [warehouseId, setWarehouseId] = useState<number>();

  const tabs: { key: Tab; label: string; visible: boolean }[] = [
    { key: 'overview', label: 'Overview', visible: p.canViewMonitoring },
    { key: 'stock', label: 'Stock', visible: p.canViewOperations },
    { key: 'transfers', label: 'Transfers', visible: p.canViewTransfers },
    { key: 'reservations', label: 'Reservations', visible: p.canViewOperations },
    { key: 'counts', label: 'Stock counts', visible: p.canViewMonitoring },
    { key: 'movements', label: 'Movement ledger', visible: p.canViewOperations },
    { key: 'structure', label: 'Warehouses & bins', visible: p.canViewStructure },
  ];
  const visible = tabs.filter((t) => t.visible);
  if (!visible.length) return <NotAvailableState feature="Warehouse Management" />;
  const active = visible.some((t) => t.key === tab) ? tab : visible[0].key;

  return (
    <div className="p-6 lg:p-8 space-y-5">
      <PageHeader
        title="Warehouses"
        subtitle="Central, regional, site and transit stock — receiving, dispatch, transfers and reconciliation."
        action={active !== 'structure' && (
          <div className="w-80"><WarehouseSelect placeholder="All warehouses" value={warehouseId} onChange={setWarehouseId} /></div>
        )}
      />
      <div className="flex gap-1 border-b border-[--line] overflow-x-auto">
        {visible.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 text-sm whitespace-nowrap border-b-2 -mb-px transition-colors ${
              active === t.key ? 'border-[--navy] text-[--navy] font-medium' : 'border-transparent text-[--steel] hover:text-[--ink]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {active === 'overview' && <WarehouseOverview warehouseId={warehouseId} />}
      {active === 'stock' && <StockPanel key={warehouseId ?? 'all'} warehouseId={warehouseId} />}
      {active === 'transfers' && <TransfersPanel warehouseId={warehouseId} />}
      {active === 'reservations' && <ReservationsPanel warehouseId={warehouseId} />}
      {active === 'counts' && <StockCountsPanel key={warehouseId ?? 'all'} warehouseId={warehouseId} />}
      {active === 'movements' && <MovementsPanel key={warehouseId ?? 'all'} warehouseId={warehouseId} />}
      {active === 'structure' && <StructurePanel />}
    </div>
  );
}
