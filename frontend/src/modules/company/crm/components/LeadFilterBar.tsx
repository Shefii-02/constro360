import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '../../../../store';
import { setFilters } from '../store/leadUiSlice';
import { useGetLeadSourcesQuery, useGetCampaignsQuery } from '../api/leadApi';
import { useLeadPermissions } from '../hooks/useLeadPermissions';
import type { AssignedUser, LeadStatus } from '../types/lead.types';

const STATUS_OPTIONS: { value: LeadStatus; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'qualified', label: 'Qualified' },
  { value: 'boq_estimate', label: 'Prepare Boq/Estimate' },
  { value: 'proposal_sent', label: 'Proposal Sent' },
  { value: 'negotiation', label: 'Negotiation' },
  { value: 'won', label: 'Won' },
  { value: 'lost', label: 'Lost' },
];

interface LeadFilterBarProps {
  // Wire this to your staff/users query — no such endpoint was in the files shared.
  staffOptions?: AssignedUser[];
}

export function LeadFilterBar({ staffOptions = [] }: LeadFilterBarProps) {
  const dispatch = useDispatch();
  const activeTab = useSelector((s: RootState) => s.leadUi.activeTab);
  const filters = useSelector((s: RootState) => s.leadUi.filters);
  const { canSeeLeadSource, canSeeCampaign } = useLeadPermissions();

  const { data: sources } = useGetLeadSourcesQuery(undefined, { skip: !canSeeLeadSource });
  const { data: campaigns } = useGetCampaignsQuery(undefined, { skip: !canSeeCampaign });

  // Local input state so typing doesn't fire a request on every keystroke.
  const [searchInput, setSearchInput] = useState(filters.search ?? '');

  useEffect(() => {
    const handle = setTimeout(() => {
      if (searchInput !== (filters.search ?? '')) {
        dispatch(setFilters({ search: searchInput || undefined }));
      }
    }, 400);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  return (
    <div className="flex flex-wrap items-center gap-3 p-4 bg-white border border-[--line] rounded-xl mb-4">
      <input
        type="search"
        value={searchInput}
        onChange={(e) => setSearchInput(e.target.value)}
        placeholder="Search name, email or mobile…"
        className="px-3 py-2 text-sm border border-[--line] rounded-lg min-w-[220px] flex-1"
      />

      {/* Only shown on 'all' — other tabs already fix the status via getTabOverrides */}
      {activeTab === 'all' && (
        <select
          value={filters.status ?? ''}
          onChange={(e) =>
            dispatch(setFilters({ status: (e.target.value || undefined) as LeadStatus | undefined }))
          }
          className="px-3 py-2 text-sm border border-[--line] rounded-lg"
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      )}

      {canSeeLeadSource && (
        <select
          value={filters.source_id ?? ''}
          onChange={(e) => dispatch(setFilters({ source_id: e.target.value ? Number(e.target.value) : undefined }))}
          className="px-3 py-2 text-sm border border-[--line] rounded-lg"
        >
          <option value="">All sources</option>
          {sources?.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      )}

      {canSeeCampaign && (
        <select
          value={filters.campaign_id ?? ''}
          onChange={(e) => dispatch(setFilters({ campaign_id: e.target.value ? Number(e.target.value) : undefined }))}
          className="px-3 py-2 text-sm border border-[--line] rounded-lg"
        >
          <option value="">All campaigns</option>
          {campaigns?.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      )}

      {staffOptions.length > 0 && (
        <select
          value={filters.assigned_to ?? ''}
          onChange={(e) => dispatch(setFilters({ assigned_to: e.target.value ? Number(e.target.value) : undefined }))}
          className="px-3 py-2 text-sm border border-[--line] rounded-lg"
        >
          <option value="">All staff</option>
          {staffOptions.map((u) => (
            <option key={u.id} value={u.id}>{u.name}</option>
          ))}
        </select>
      )}
    </div>
  );
}