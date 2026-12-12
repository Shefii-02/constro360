import type { LeadFilters, LeadTab } from '../types/lead.types';

export const LEAD_TABS: { key: LeadTab; label: string }[] = [
  { key: 'all', label: 'All Leads' },
  { key: 'unassigned', label: 'Unassigned' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'converted', label: 'Converted' },
  { key: 'closed', label: 'Closed' },
  { key: 'processing', label: 'Processing' },
  // { key: 'existing_clients', label: 'Existing Clients' },
];

/**
 * Maps a tab to the filter overrides sent to the API. Every tab except 'all'
 * fully determines status/status_in/assignment/existing_client, clearing
 * whichever of those a previous tab set. 'all' is the exception: it must
 * NOT touch `status`, since that's the one field the manual dropdown in
 * LeadFilterBar controls — clearing it here previously undid the user's
 * selection on every render.
 */
export function getTabOverrides(tab: LeadTab): Partial<LeadFilters> {
  switch (tab) {
    case 'unassigned':
      return { assignment: 'unassigned', status: undefined, status_in: undefined, existing_client: undefined };
    case 'assigned':
      return { assignment: 'assigned', status: undefined, status_in: undefined, existing_client: undefined };
    case 'converted':
      return { status: 'won', assignment: undefined, status_in: undefined, existing_client: undefined };
    case 'closed':
      return { status: 'lost', assignment: undefined, status_in: undefined, existing_client: undefined };
    case 'processing':
      return { status_in: 'contacted,qualified,proposal_sent', status: undefined, assignment: undefined, existing_client: undefined };
    case 'existing_clients':
      return { existing_client: true, status: undefined, status_in: undefined, assignment: undefined };
    case 'all':
    default:
      // status is deliberately omitted — let whatever's in filters.status (from the dropdown) pass through.
      return { status_in: undefined, assignment: undefined, existing_client: undefined };
  }
}