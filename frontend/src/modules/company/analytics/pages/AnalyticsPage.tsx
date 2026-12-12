import { ProjectProgressCard } from '../components/ProjectProgressCard';
import { ReorderAlertsPanel } from '../components/ReorderAlertsPanel';
import { useAnalyticsPermissions } from '../hooks/useAnalyticsPermissions';
import { NotAvailableState, PageHeader } from '../../shared/components/ui';

export function AnalyticsPage({ projectId }: { projectId: number }) {
  const { canViewProjectAnalytics, canViewInventoryAnalytics } = useAnalyticsPermissions();

  if (!canViewProjectAnalytics && !canViewInventoryAnalytics) return <NotAvailableState feature="Analytics" />;

  return (
    <div className="p-6 lg:p-8 space-y-5 ">
      <PageHeader title="Project Analytics" subtitle="Progress and inventory signals for this project." />
      {canViewProjectAnalytics && <ProjectProgressCard projectId={projectId} />}
      {canViewInventoryAnalytics && <ReorderAlertsPanel projectId={projectId} />}
    </div>
  );
}
