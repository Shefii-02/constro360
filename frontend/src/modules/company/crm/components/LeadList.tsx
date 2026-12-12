import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import type { RootState } from '../../../../store';
import { useDeleteLeadMutation, useGetLeadsQuery } from '../api/leadApi';
import { selectLead, setFilters } from '../store/leadUiSlice';
import { useLeadPermissions } from '../hooks/useLeadPermissions';
import type { Lead } from '../types/lead.types';
import { Pagination } from './pagination';
import { getTabOverrides } from '../constants/leadTabs';
import { LeadTabs } from './leadTabs';
import { LeadFilterBar } from './LeadFilterBar';
import { LeadAssignStaffDrawer } from './LeadAssignStaffDrawer';
import { LeadQuickActivityDrawer } from './LeadQuickActivityDrawer';
import { formatMoney } from '../../shared/utils/format';
import ActionDropdown from '../../shared/components/ActionButtonDropdown';
import { Table, Td, Th, Tr, Thead, Tbody } from '../../shared/components/ui';

export function LeadList() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const activeTab = useSelector((s: RootState) => s.leadUi.activeTab);
  const filters = useSelector((s: RootState) => s.leadUi.filters);
  const { canDeleteLead } = useLeadPermissions();
  const [deleteLead] = useDeleteLeadMutation();

  // Row-scoped action state — which lead (if any) currently has its
  // assign-staff or log-activity drawer open.
  const [assigningLead, setAssigningLead] = useState<Lead | null>(null);
  const [loggingActivityLead, setLoggingActivityLead] = useState<Lead | null>(null);

  const queryParams = { ...filters, ...getTabOverrides(activeTab) };
  const { data, isLoading, isError, error } = useGetLeadsQuery(queryParams);

  const isFeatureBlocked = (error as any)?.data?.error === 'feature_not_enabled';

  // The route itself still needs registering wherever /company/crm/leads
  // currently lives in your route config — this call alone won't create it.
  function goToLead(lead: Lead) {
    navigate(`/company/crm/leads/${lead.id}`);
  }

  

  return (
    <div>
      <LeadTabs />
      <LeadFilterBar />

      {isLoading && <div className="p-4 text-sm text-[--steel]">Loading leads…</div>}

      {isError && (
        <div className="p-4 text-sm text-[--rust] bg-[--rust-bg] rounded-lg">
          {isFeatureBlocked
            ? 'Lead management is not enabled for your account. Contact your admin to enable it.'
            : 'Could not load leads. Please try again.'}
        </div>
      )}

      {!isLoading && !isError && (
        <>
          <div className="overflow-x-auto">
            <Table>
              <Thead>
                <Tr className="text-left border-b border-[--line] bg-[--paper]">
                  <Th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Lead Code</Th>
                  <Th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Name</Th>
                  <Th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Phone</Th>
                  <Th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Source</Th>
                  <Th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Campaign</Th>
                  <Th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Est. Value</Th>
                  <Th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Status</Th>
                  <Th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Assigned To</Th>
                  <Th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]" />
                </Tr>
              </Thead>
              <Tbody>
                {data?.data.length ? (
                  data.data.map((lead: Lead) => (
                    <Tr
                      key={lead.id}
                      className="border-b border-[--line] hover:bg-[--paper] cursor-pointer transition-colors"
                      onClick={() => goToLead(lead)}
                    >
                      <Td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">{lead.lead_code}</Td>
                      <Td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">{lead.name}</Td>
                      <Td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">{lead.phone}</Td>

                      <Td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">{lead.source?.name ?? '—'}</Td>

                      <Td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">{lead.campaign?.name ?? '—'}</Td>

                      <Td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">
                        {lead.estimated_value != null && Number(lead.estimated_value) > 0 ? formatMoney(Number(lead.estimated_value)) : '—'}
                      </Td>
                      <Td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line] capitalize">
                        {lead.status.replace('_', ' ')}
                      </Td>
                      <Td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">
                        {lead.assigned_to?.name ?? 'Unassigned'}
                      </Td>
                      <Td
                        className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line] text-right"
                      >
                        <div onClick={(e) => e.stopPropagation()}>
                          <ActionDropdown
                            actions={[
                              {
                                label: 'View',
                                onClick: () => goToLead(lead),
                              },
                              {
                                label: 'Edit',
                                onClick: () => dispatch(selectLead(lead.id)),
                              },
                              {
                                label: 'Log activity',
                                onClick: () => setLoggingActivityLead(lead),
                              },
                              {
                                label: lead.assigned_to ? 'Switch staff' : 'Assign staff',
                                onClick: () => setAssigningLead(lead),
                              },
                              ...(canDeleteLead
                                ? [
                                    {
                                      label: 'Delete',
                                      danger: true,
                                      onClick: async () => {
                                        const confirmed = window.confirm(
                                          `Delete lead ${lead.lead_code}? This cannot be undone.`
                                        )
                                        if (confirmed) {
                                          await deleteLead(lead.id).unwrap()
                                        }
                                      },
                                    },
                                  ]
                                : []),
                            ]}
                          />
                        </div>
                      </Td>
                    </Tr>
                  ))
                ) : (
                  <Tr>
                    <td colSpan={8} className="py-8 text-center text-[13px] text-[--steel]">
                      No leads match these filters.
                    </td>
                  </Tr>
                )}
              </Tbody>
            </Table>
          </div>

          {data?.meta && <Pagination meta={data.meta} onPageChange={(page) => dispatch(setFilters({ page }))} />}
        </>
      )}

      <LeadAssignStaffDrawer lead={assigningLead} onClose={() => setAssigningLead(null)} />
      <LeadQuickActivityDrawer lead={loggingActivityLead} onClose={() => setLoggingActivityLead(null)} />
    </div>
  );
}

export { setFilters };