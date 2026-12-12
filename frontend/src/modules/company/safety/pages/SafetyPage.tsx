import { useState } from 'react';
import { NotAvailableState, PageHeader } from '../../shared/components/ui';
import { useSafetyPermissions } from '../hooks/useSafetyPermissions';
import { AuditsPanel } from '../components/AuditsPanel';
import { CertificationsPanel, PpePanel, TrainingPanel } from '../components/CompliancePanels';
import { IncidentsPanel } from '../components/IncidentsPanel';
import { ProjectSelect } from '../../shared/components/ProjectSelect';
import { SafetyOverview } from '../components/SafetyOverview';

type Tab = 'overview' | 'incidents' | 'audits' | 'ppe' | 'training' | 'certifications';

export function SafetyPage({ projectId: scopedProjectId }: { projectId?: number }) {
  const perms = useSafetyPermissions();
  const [tab, setTab] = useState<Tab>('overview');
  const [pickedProject, setPickedProject] = useState<number>();
  const projectId = scopedProjectId ?? pickedProject;

  const tabs: { key: Tab; label: string; visible: boolean }[] = [
    { key: 'overview', label: 'Overview', visible: perms.canViewCompliance },
    { key: 'incidents', label: 'Incidents', visible: perms.canViewIncidents },
    { key: 'audits', label: 'Audits & checklists', visible: perms.canViewSiteSafety },
    { key: 'ppe', label: 'PPE compliance', visible: perms.canViewSiteSafety },
    { key: 'training', label: 'Training', visible: perms.canViewCompliance },
    { key: 'certifications', label: 'Certifications', visible: perms.canViewCompliance },
  ];
  const visible = tabs.filter((t) => t.visible);

  if (visible.length === 0) return <NotAvailableState feature="Safety Management" />;
  const active = visible.some((t) => t.key === tab) ? tab : visible[0].key;

  return (
    <div className="p-6 lg:p-8 space-y-5">
      <PageHeader
        title="Safety"
        subtitle="Site safety audits, PPE, incidents and compliance."
        action={!scopedProjectId && active !== 'certifications' && (
          <div className="w-72"><ProjectSelect allowAll value={pickedProject} onChange={setPickedProject} /></div>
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
      {active === 'overview' && <SafetyOverview projectId={projectId} />}
      {active === 'incidents' && <IncidentsPanel projectId={projectId} />}
      {active === 'audits' && <AuditsPanel projectId={projectId} />}
      {active === 'ppe' && <PpePanel projectId={projectId} />}
      {active === 'training' && <TrainingPanel projectId={projectId} />}
      {active === 'certifications' && <CertificationsPanel />}
    </div>
  );
}
