import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { LeadList } from '../components/LeadList';
import { LeadForm } from '../components/LeadForm';
import { useGetLeadQuery, useGetAssignableStaffQuery } from '../api/leadApi';
import { useLeadPermissions } from '../hooks/useLeadPermissions';
import { selectLead } from '../store/leadUiSlice';
import type { RootState } from '../../../../store';
import { Button, NotAvailableState, PageHeader } from '../../shared/components/ui';
import { Drawer } from '../../shared/components/ui/drawer';
import { LeadToolbar } from '../components/LeadToolbar';
/**
 * Top-level route component for /company/crm/leads.
 * If the user has no view permission at all, this renders a clean
 * "not available" state instead of an empty/broken table — same principle
 * as the backend: absent, not just visually disabled.
 */
export function LeadsPage() {
  const dispatch = useDispatch();
  const selectedLeadId = useSelector((state: RootState) => state.leadUi.selectedLeadId);
  const { canViewLeads, canCreateLead } = useLeadPermissions();
  const [showForm, setShowForm] = useState(false);

  const { data: selectedLead } = useGetLeadQuery(selectedLeadId ?? 0, { skip: selectedLeadId === null });
  const { data: staffOptions } = useGetAssignableStaffQuery(undefined, { skip: !selectedLeadId && !showForm });

  if (!canViewLeads) return <NotAvailableState feature="Lead management" />;
  return (
    <div className="p-6 lg:p-8 space-y-5 ">

      <PageHeader
        title="Leads"
        subtitle="Track and qualify inbound leads before they become proposals."
        action={
          <div className="flex items-center gap-2">
            <LeadToolbar />
            {canCreateLead && (
              <Button variant="primary" onClick={() => setShowForm(true)}>
                New Lead
              </Button>
            )}
          </div>
        }
      />

      <LeadList />
      {canCreateLead && (
        <Drawer
          open={showForm}
          onClose={() => setShowForm(false)}
          title="New Lead"
          description="Add a new inbound lead to the pipeline."
        >
          <LeadForm staffOptions={staffOptions ?? []} onCreated={() => setShowForm(false)} />
        </Drawer>
      )}

      <Drawer
        open={selectedLeadId !== null}
        onClose={() => dispatch(selectLead(null))}
        title="Edit Lead"
        description="Update lead details and assign or switch staff."
      >
        {selectedLead ? (
          <LeadForm
            lead={selectedLead}
            staffOptions={staffOptions ?? []}
            onSaved={() => dispatch(selectLead(null))}
          />
        ) : (
          <div className="p-4 text-sm text-[--steel]">Loading lead details…</div>
        )}
      </Drawer>
    </div>
  );
}
