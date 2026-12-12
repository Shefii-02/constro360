import { useState } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '../../../../store';
import { LibraryTab } from '../components/LibraryTab';
import { ContractsTab, DmsDashboardTab, DrawingRegisterTab, ReviewsTab } from '../components/OtherTabs';
import { NotAvailableState, PageHeader } from '../../shared/components/ui';

type Tab = 'dashboard' | 'library' | 'drawings' | 'reviews' | 'contracts';
const TABS: { key: Tab; label: string }[] = [{ key: 'dashboard', label: 'Overview' }, { key: 'library', label: 'Library' }, { key: 'drawings', label: 'Drawing register' }, { key: 'reviews', label: 'Reviews & signatures' }, { key: 'contracts', label: 'Contracts' }];

/** Company-wide (/documents) or project-scoped (/projects/:id/documents). */
export function DocumentsPage({ projectId }: { projectId?: number }) {
  const enabled = useSelector((s: RootState) => s.featureAccess.modules['DMS'] === true);
  const [tab, setTab] = useState<Tab>('library');
  if (!enabled) return <NotAvailableState feature="Document Management" />;
  return (
    <div className="p-6 lg:p-8 space-y-5">
      <PageHeader title="Documents" subtitle="Drawings, contracts and site paperwork — folders, versions, review, signatures and an audit trail." />
      <div className="flex gap-1 border-b border-[--line] overflow-x-auto">{TABS.map((t) => <button key={t.key} onClick={() => setTab(t.key)} className={`px-4 py-2 text-sm whitespace-nowrap border-b-2 -mb-px ${tab === t.key ? 'border-[--navy] text-[--navy] font-medium' : 'border-transparent text-[--steel] hover:text-[--ink]'}`}>{t.label}</button>)}</div>
      {tab === 'dashboard' && <DmsDashboardTab projectId={projectId} onTab={(k) => setTab(k as Tab)} />}
      {tab === 'library' && <LibraryTab projectId={projectId} />}
      {tab === 'drawings' && <DrawingRegisterTab projectId={projectId} />}
      {tab === 'reviews' && <ReviewsTab />}
      {tab === 'contracts' && <ContractsTab projectId={projectId} />}
    </div>
  );
}
