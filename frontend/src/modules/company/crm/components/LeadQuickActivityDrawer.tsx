import { Drawer } from '../../shared/components/ui/drawer';
import { LeadActivityForm } from './Leadactivityform';
import type { Lead } from '../types/lead.types';

interface LeadQuickActivityDrawerProps {
  /** The lead to log an activity against, or null to keep the drawer closed. */
  lead: Lead | null;
  onClose: () => void;
}

export function LeadQuickActivityDrawer({ lead, onClose }: LeadQuickActivityDrawerProps) {
  return (
    <Drawer
      open={lead !== null}
      onClose={onClose}
      title="Log activity"
      description={lead ? `${lead.lead_code} · ${lead.name}` : undefined}
    >
      {lead && <LeadActivityForm leadId={lead.id} onSaved={onClose} onCancel={onClose} />}
    </Drawer>
  );
}