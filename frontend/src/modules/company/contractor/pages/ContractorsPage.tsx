import { useState } from 'react';
import { ContractorList } from '../components/ContractorList';
import { ContractorForm } from '../components/ContractorForm';
import { LedgerPanel, RunningBillsPanel, WorkOrdersPanel } from '../components/ContractorPanels';
import { useContractorPermissions } from '../hooks/useContractorPermissions';
import { Button, NotAvailableState, PageHeader } from '../../shared/components/ui';

type Tab = 'contractors' | 'workorders' | 'bills' | 'ledger';

const TABS: { key: Tab; label: string }[] = [
  { key: 'contractors', label: 'Contractors' },
  { key: 'workorders', label: 'Work orders' },
  { key: 'bills', label: 'Running bills' },
  { key: 'ledger', label: 'Payment ledger' },
];

export function ContractorsPage() {
  const { canViewContractors, canRegisterContractor } = useContractorPermissions();
  const [showForm, setShowForm] = useState(false);
  const [tab, setTab] = useState<Tab>('contractors');

  if (!canViewContractors) return <NotAvailableState feature="Contractor Management" />;

  return (
    <div className="p-6 lg:p-8 space-y-5">
      <PageHeader
        title="Contractors"
        subtitle="Register contractors, issue work orders, process running bills and track payments."
        action={
          tab === 'contractors' && canRegisterContractor && (
            <Button variant={showForm ? 'secondary' : 'primary'} onClick={() => setShowForm((v) => !v)}>
              {showForm ? 'Close' : 'Register Contractor'}
            </Button>
          )
        }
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
      {tab === 'contractors' && (<>
        {showForm && canRegisterContractor && <ContractorForm onCreated={() => setShowForm(false)} />}
        <ContractorList />
      </>)}
      {tab === 'workorders' && <WorkOrdersPanel />}
      {tab === 'bills' && <RunningBillsPanel />}
      {tab === 'ledger' && <LedgerPanel />}
    </div>
  );
}
