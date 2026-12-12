import { useState } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '../../../../store';
import { NotAvailableState, PageHeader } from '../../shared/components/ui';
import { OverviewTab } from '../components/OverviewTab';
import { BranchesTab } from '../components/BranchesTab';
import { AssignTab, ReportsTab } from '../components/ReportsAndAssign';

type Tab = 'overview' | 'branches' | 'reports' | 'assign';
const TABS: { key: Tab; label: string }[] = [{ key: 'overview', label: 'Group overview' }, { key: 'branches', label: 'Branches' }, { key: 'reports', label: 'Consolidated reports' }, { key: 'assign', label: 'Assign records' }];

export function BranchesPage() {
  const enabled = useSelector((s: RootState) => s.featureAccess.modules['BRANCH'] === true);
  const [tab, setTab] = useState<Tab>('overview');
  if (!enabled) return <NotAvailableState feature="Multi-Branch" />;
  return (
    <div className="p-6 lg:p-8 space-y-5">
      <PageHeader title="Branches" subtitle="Organisation structure, branch users, financial consolidation and branch-wise performance." />
      <div className="flex gap-1 border-b border-[--line] overflow-x-auto print:hidden">{TABS.map((t) => <button key={t.key} onClick={() => setTab(t.key)} className={`px-4 py-2 text-sm whitespace-nowrap border-b-2 -mb-px ${tab === t.key ? 'border-[--navy] text-[--navy] font-medium' : 'border-transparent text-[--steel] hover:text-[--ink]'}`}>{t.label}</button>)}</div>
      {tab === 'overview' && <OverviewTab />}
      {tab === 'branches' && <BranchesTab />}
      {tab === 'reports' && <ReportsTab />}
      {tab === 'assign' && <AssignTab />}
    </div>
  );
}
