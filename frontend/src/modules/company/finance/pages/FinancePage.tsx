import { useState } from 'react';
import { NotAvailableState, PageHeader } from '../../shared/components/ui';
import { ProjectSelect } from '../../shared/components/ProjectSelect';
import { useFinancePermissions } from '../hooks/useFinancePermissions';
import { BudgetPanel } from '../components/BudgetPanel';
import { CashFlowPanel } from '../components/CashFlowPanel';
import { ExpensesPanel } from '../components/ExpensesPanel';
import { FinanceOverview } from '../components/FinanceOverview';
import { InvoicesPanel } from '../components/InvoicesPanel';
import { PettyCashPanel } from '../components/PettyCashPanel';

type Tab = 'overview' | 'invoices' | 'expenses' | 'petty' | 'budget' | 'cashflow';

export function FinancePage({ projectId: scopedProjectId }: { projectId?: number }) {
  const p = useFinancePermissions();
  const [tab, setTab] = useState<Tab>('overview');
  const [picked, setPicked] = useState<number>();
  const projectId = scopedProjectId ?? picked;

  const tabs: { key: Tab; label: string; visible: boolean }[] = [
    { key: 'overview', label: 'Overview', visible: p.canViewReports },
    { key: 'invoices', label: 'Invoices & collections', visible: p.canViewInvoices },
    { key: 'expenses', label: 'Expenses', visible: p.canViewExpenses },
    { key: 'petty', label: 'Petty cash', visible: p.canViewExpenses },
    { key: 'budget', label: 'Budget vs actual', visible: p.canViewBudget },
    { key: 'cashflow', label: 'Cash flow', visible: p.canViewReports },
  ];
  const visible = tabs.filter((t) => t.visible);
  if (!visible.length) return <NotAvailableState feature="Finance & Cost Control" />;
  const active = visible.some((t) => t.key === tab) ? tab : visible[0].key;

  return (
    <div className="p-6 lg:p-8 space-y-5">
      <PageHeader
        title="Finance"
        subtitle="GST invoicing, collections, expenses, petty cash, budgets and financial reports."
        action={!scopedProjectId && (
          <div className="w-72"><ProjectSelect allowAll value={picked} onChange={setPicked} /></div>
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
      {active === 'overview' && <FinanceOverview projectId={projectId} />}
      {active === 'invoices' && <InvoicesPanel projectId={projectId} />}
      {active === 'expenses' && <ExpensesPanel projectId={projectId} />}
      {active === 'petty' && <PettyCashPanel projectId={projectId} />}
      {active === 'budget' && <BudgetPanel key={projectId} projectId={projectId} />}
      {active === 'cashflow' && <CashFlowPanel projectId={projectId} />}
    </div>
  );
}
