import { useState, type ReactNode } from 'react';
import { useDeleteOpportunityMutation, useGetOpportunitiesForLeadQuery } from '../api/leadApi';
import { Badge, EmptyState } from '../../shared/components/ui';
import { Drawer } from '../../shared/components/ui/drawer';
import { OpportunityForm } from './Opportunityform';
import type { Opportunity, OpportunityStatus } from '../types/lead.types';

interface LeadOpportunitySectionProps {
  leadId: number;
}

const STATUS_TONE: Record<OpportunityStatus, 'navy' | 'green' | 'rust'> = {
  open: 'navy',
  won: 'green',
  lost: 'rust',
};

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="py-2 border-b border-[--line] last:border-b-0 flex items-start justify-between gap-4">
      <span className="text-[12px] text-[--steel]">{label}</span>
      <span className="text-[13px] text-[--ink] text-right">{value ?? '—'}</span>
    </div>
  );
}

export function LeadOpportunitySection({ leadId }: LeadOpportunitySectionProps) {
  const { data: opportunities, isLoading } = useGetOpportunitiesForLeadQuery(leadId);
  const [deleteOpportunity] = useDeleteOpportunityMutation();

  const [viewingOpportunity, setViewingOpportunity] = useState<Opportunity | null>(null);
  const [editingOpportunity, setEditingOpportunity] = useState<Opportunity | null>(null);

  async function handleDelete(opp: Opportunity) {
    if (!window.confirm(`Delete opportunity "${opp.title}"? This cannot be undone.`)) return;
    await deleteOpportunity({ id: opp.id, leadId }).unwrap();
  }

  return (
    <div className="bg-white border border-[--line] rounded-xl p-5">
      {isLoading && <p className="text-sm text-[--steel]">Loading opportunities…</p>}
      {!isLoading && opportunities?.length === 0 && <EmptyState title="No opportunities yet." />}

      <div className="space-y-3">
        {opportunities?.map((opp) => (
          <div key={opp.id} className="border border-[--line] rounded-lg p-3">
            <div className="flex items-start justify-between gap-2">
              <button className="text-left" onClick={() => setViewingOpportunity(opp)}>
                <p className="text-[13px] font-medium text-[--ink] hover:text-[--navy]">{opp.title}</p>
                <p className="text-[12px] text-[--steel] mt-0.5">
                  {opp.opportunity_number}
                  {opp.stage ? ` · ${opp.stage}` : ''}
                </p>
              </button>
              <Badge tone={STATUS_TONE[opp.status]}>{opp.status}</Badge>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-[12px] text-[--steel]">
              {opp.estimated_value != null && <span>₹{opp.estimated_value.toLocaleString('en-IN')}</span>}
              {opp.probability != null && <span>{opp.probability}% probability</span>}
              {opp.assigned_to && <span>Owner: {opp.assigned_to.name}</span>}
              {opp.expected_start_date && <span>Start: {opp.expected_start_date}</span>}
            </div>

            <div className="flex items-center gap-3 mt-2 text-[12px]">
              <button onClick={() => setViewingOpportunity(opp)} className="text-[--navy] hover:underline">
                View
              </button>
              <button onClick={() => setEditingOpportunity(opp)} className="text-[--navy] hover:underline">
                Edit
              </button>
              <button onClick={() => handleDelete(opp)} className="text-[--rust] hover:underline">
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      <Drawer
        open={viewingOpportunity !== null}
        onClose={() => setViewingOpportunity(null)}
        title={viewingOpportunity?.title ?? 'Opportunity'}
        description={viewingOpportunity?.opportunity_number}
      >
        {viewingOpportunity && (
          <div>
            <DetailRow label="Status" value={<span className="capitalize">{viewingOpportunity.status}</span>} />
            <DetailRow label="Stage" value={viewingOpportunity.stage} />
            <DetailRow label="Project type" value={viewingOpportunity.project_type} />
            <DetailRow label="Location" value={viewingOpportunity.location} />
            <DetailRow
              label="Approx. area"
              value={viewingOpportunity.estimated_area != null ? `${viewingOpportunity.estimated_area} sq.ft` : null}
            />
            <DetailRow
              label="Expected value"
              value={
                viewingOpportunity.estimated_value != null
                  ? `₹${viewingOpportunity.estimated_value.toLocaleString('en-IN')}`
                  : null
              }
            />
            <DetailRow label="Expected start" value={viewingOpportunity.expected_start_date} />
            <DetailRow
              label="Probability"
              value={viewingOpportunity.probability != null ? `${viewingOpportunity.probability}%` : null}
            />
            <DetailRow label="Assigned to" value={viewingOpportunity.assigned_to?.name} />
            <div className="py-3">
              <span className="block text-[12px] text-[--steel] mb-1">Notes</span>
              <p className="text-[13px] text-[--ink] whitespace-pre-wrap">{viewingOpportunity.notes || '—'}</p>
            </div>
          </div>
        )}
      </Drawer>

      <Drawer
        open={editingOpportunity !== null}
        onClose={() => setEditingOpportunity(null)}
        title="Edit Opportunity"
        description={editingOpportunity?.opportunity_number}
      >
        {editingOpportunity && (
          <OpportunityForm
            leadId={leadId}
            opportunity={editingOpportunity}
            onSaved={() => setEditingOpportunity(null)}
            onCancel={() => setEditingOpportunity(null)}
          />
        )}
      </Drawer>
    </div>
  );
}