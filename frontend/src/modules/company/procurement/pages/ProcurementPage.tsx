import { useState } from 'react';
import { PurchaseOrderList } from '../components/PurchaseOrderList';
import { GrnPanel, MaterialRequestsPanel, ProcurementAnalyticsPanel, RequisitionsPanel } from '../components/ProcurementPanels';
import { useProcurementPermissions } from '../hooks/useProcurementPermissions';
import { NotAvailableState, PageHeader } from '../../shared/components/ui';
import { ProjectSelect } from '../../shared/components/ProjectSelect';

type Tab = 'requests' | 'requisitions' | 'orders' | 'grns' | 'analytics';

const TABS: { key: Tab; label: string }[] = [
  { key: 'requests', label: 'Material requests' },
  { key: 'requisitions', label: 'Requisitions' },
  { key: 'orders', label: 'Purchase orders' },
  { key: 'grns', label: 'Goods receipts' },
  { key: 'analytics', label: 'Analytics' },
];

export function ProcurementPage() {
  const { canViewPOs } = useProcurementPermissions();
  const [tab, setTab] = useState<Tab>('orders');
  const [projectId, setProjectId] = useState<number>();

  if (!canViewPOs) return <NotAvailableState feature="Procurement" />;

  return (
    <div className="p-6 lg:p-8 space-y-5">
      <PageHeader
        title="Procurement"
        subtitle="Material requests, requisitions, purchase orders, goods receipts and spend analytics."
        action={(tab === 'requests' || tab === 'requisitions') && (
          <div className="w-72"><ProjectSelect allowAll value={projectId} onChange={setProjectId} /></div>
        )}
      />
      <div className="flex gap-1 border-b border-[--line] overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 text-sm whitespace-nowrap border-b-2 -mb-px transition-colors ${
              tab === t.key ? 'border-[--navy] text-[--navy] font-medium' : 'border-transparent text-[--steel] hover:text-[--ink]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'requests' && <MaterialRequestsPanel projectId={projectId} />}
      {tab === 'requisitions' && <RequisitionsPanel projectId={projectId} />}
      {tab === 'orders' && <PurchaseOrderList />}
      {tab === 'grns' && <GrnPanel />}
      {tab === 'analytics' && <ProcurementAnalyticsPanel />}
    </div>
  );
}
