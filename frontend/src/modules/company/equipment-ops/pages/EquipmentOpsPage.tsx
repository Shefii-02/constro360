import { useState } from 'react';
import { NotAvailableState, PageHeader } from '../../shared/components/ui';
import { useEquipmentOpsPermissions } from '../hooks/useEquipmentOpsPermissions';
import { FleetPanel } from '../components/FleetPanel';
import { FuelLogsPanel, UsageLogsPanel } from '../components/LogsPanel';
import { MaintenancePanel } from '../components/MaintenancePanel';
import { UtilizationPanel } from '../components/UtilizationPanel';

type Tab = 'fleet' | 'usage' | 'fuel' | 'maintenance' | 'utilization';

export function EquipmentOpsPage() {
  const p = useEquipmentOpsPermissions();
  const [tab, setTab] = useState<Tab>('fleet');
  const tabs: { key: Tab; label: string; visible: boolean }[] = [
    { key: 'fleet', label: 'Fleet board', visible: p.canViewOps },
    { key: 'usage', label: 'Usage logs', visible: p.canViewOps },
    { key: 'fuel', label: 'Fuel', visible: p.canViewOps },
    { key: 'maintenance', label: 'Maintenance', visible: p.canViewMaintenance },
    { key: 'utilization', label: 'Utilization & cost', visible: p.canViewCosts },
  ];
  const visible = tabs.filter((t) => t.visible);
  if (!visible.length) return <NotAvailableState feature="Equipment Operations" />;
  const active = visible.some((t) => t.key === tab) ? tab : visible[0].key;

  return (
    <div className="p-6 lg:p-8 space-y-5">
      <PageHeader title="Equipment operations" subtitle="Machine deployment, operators, hour-meter and fuel logs, maintenance and running cost." />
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
      {active === 'fleet' && <FleetPanel />}
      {active === 'usage' && <UsageLogsPanel />}
      {active === 'fuel' && <FuelLogsPanel />}
      {active === 'maintenance' && <MaintenancePanel />}
      {active === 'utilization' && <UtilizationPanel />}
    </div>
  );
}
