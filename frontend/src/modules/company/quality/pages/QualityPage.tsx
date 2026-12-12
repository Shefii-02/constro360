import { useState } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '../../../../store';
import { NotAvailableState, PageHeader } from '../../shared/components/ui';
import { QualityDashboardTab } from '../components/QualityDashboardTab';
import { InspectionsTab } from '../components/InspectionsTab';
import { NcrsTab } from '../components/NcrsTab';
import { ChecklistsTab } from '../components/ChecklistsTab';
import { ReportTab } from '../components/ReportTab';

type Tab = 'dashboard' | 'inspections' | 'ncrs' | 'checklists' | 'report';
const TABS: { key: Tab; label: string }[] = [
  { key: 'dashboard', label: 'Dashboard' }, { key: 'inspections', label: 'Inspections' }, { key: 'ncrs', label: 'NCRs' }, { key: 'checklists', label: 'Checklist templates' }, { key: 'report', label: 'Compliance report' },
];

/** Used both company-wide (/quality) and scoped to one project (/projects/:id/quality). */
export function QualityPage({ projectId }: { projectId?: number }) {
  const enabled = useSelector((s: RootState) => s.featureAccess.modules['QUALITY'] === true);
  const [tab, setTab] = useState<Tab>('dashboard');
  if (!enabled) return <NotAvailableState feature="Quality Management" />;

  return (
    <div className="p-6 lg:p-8 space-y-5">
      <PageHeader title="Quality" subtitle={projectId ? 'Inspections, non-conformances and compliance for this project.' : 'Inspections, checklists, non-conformance reports and compliance across all projects.'} />
      <div className="flex gap-1 border-b border-[--line] overflow-x-auto print:hidden">
        {TABS.map((t) => <button key={t.key} onClick={() => setTab(t.key)} className={`px-4 py-2 text-sm whitespace-nowrap border-b-2 -mb-px ${tab === t.key ? 'border-[--navy] text-[--navy] font-medium' : 'border-transparent text-[--steel] hover:text-[--ink]'}`}>{t.label}</button>)}
      </div>
      {tab === 'dashboard' && <QualityDashboardTab projectId={projectId} />}
      {tab === 'inspections' && <InspectionsTab projectId={projectId} />}
      {tab === 'ncrs' && <NcrsTab projectId={projectId} />}
      {tab === 'checklists' && <ChecklistsTab />}
      {tab === 'report' && <ReportTab projectId={projectId} />}
    </div>
  );
}
