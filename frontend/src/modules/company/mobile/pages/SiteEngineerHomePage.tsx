import { useState } from 'react';
import { DprForm } from '../components/DprForm';
import { useMobilePermissions } from '../hooks/useMobilePermissions';
import { Card, NotAvailableState, PageHeader } from '../../shared/components/ui';

/**
 * Mobile-app-shaped landing screen: one primary action (submit DPR),
 * matching the "Site Engineer Mobile App > Daily Operations" section of
 * the proposal. A real app would add Task Updates / Site Photos /
 * Material Requests as sibling screens reusing Module 4/6/7's existing
 * forms — not rebuilt here since they already exist elsewhere in this
 * project; this page demonstrates the mobile-only piece (DPR) plus how
 * an existing module's screen would sit alongside it.
 */
export function SiteEngineerHomePage({ projectId }: { projectId: number }) {
  const { canSubmitDpr } = useMobilePermissions();
  const [submitted, setSubmitted] = useState(false);

  if (!canSubmitDpr) return <NotAvailableState feature="The Site Engineer app" />;

  return (
    <div className="p-6 max-w-sm mx-auto">
      <PageHeader title="Today's Report" subtitle="Daily progress report for this site." />
      {submitted ? (
        <Card className="text-center py-8">
          <div className="w-9 h-9 rounded-full bg-[--green-bg] text-[--green] flex items-center justify-center mx-auto mb-3 font-semibold">
            ✓
          </div>
          <p className="text-sm font-medium text-[--ink]">DPR submitted for today.</p>
        </Card>
      ) : (
        <DprForm projectId={projectId} onSubmitted={() => setSubmitted(true)} />
      )}
    </div>
  );
}
