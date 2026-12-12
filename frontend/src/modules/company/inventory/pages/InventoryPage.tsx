import { useState } from 'react';
import { SiteInventoryTable } from '../components/SiteInventoryTable';
import { StockTransactionForm } from '../components/StockTransactionForm';
import { useInventoryPermissions } from '../hooks/useInventoryPermissions';
import { Button, NotAvailableState, PageHeader } from '../../shared/components/ui';

export function InventoryPage({ projectId }: { projectId: number }) {
  const { canViewSiteInventory, canRecordStock } = useInventoryPermissions();
  const [showForm, setShowForm] = useState(false);

  if (!canViewSiteInventory) return <NotAvailableState feature="Inventory" />;

  return (
    <div className="p-6 lg:p-8 space-y-5 ">
      <PageHeader
        title="Site Inventory"
        subtitle="Stock levels and transactions for this project."
        action={
          canRecordStock && (
            <Button variant={showForm ? 'secondary' : 'primary'} onClick={() => setShowForm((v) => !v)}>
              {showForm ? 'Close' : 'Record Transaction'}
            </Button>
          )
        }
      />

      {showForm && canRecordStock && <StockTransactionForm projectId={projectId} onSaved={() => setShowForm(false)} />}

      <SiteInventoryTable projectId={projectId} />
    </div>
  );
}
