import { useState } from 'react';
import { useCreateEstimateVersionMutation, useGetBoqsForLeadQuery, useGetEstimatesForBoqQuery } from '../api/leadApi';
import { Badge, EmptyState } from '../../shared/components/ui';
import type { EstimateStatus } from '../types/lead.types';

interface LeadBoqEstimateSectionProps {
  leadId: number;
}

const ESTIMATE_STATUS_TONE: Partial<Record<EstimateStatus, 'amber' | 'green' | 'navy' | 'rust'>> = {
  draft: 'amber',
  approved: 'green',
  cancelled: 'rust',
  confirmed: 'green',
  supersede: 'rust',
};

function EstimateVersions({ boqId }: { boqId: number }) {
  const { data: estimates, isLoading } = useGetEstimatesForBoqQuery(boqId);
  const [createVersion, { isLoading: isRevising }] = useCreateEstimateVersionMutation();

  if (isLoading) return <p className="text-[12px] text-[--steel] py-2">Loading estimates…</p>;
  if (!estimates?.length) return <p className="text-[12px] text-[--steel] py-2">No estimates yet for this BOQ.</p>;

  const latest = estimates[0];

  return (
    <div className="pl-4 border-l-2 border-[--line] mt-2 space-y-2">
      {estimates.map((est) => (
        <div key={est.id} className="flex items-center justify-between text-[12.5px]">
          <span className="text-[--ink]">
            {est.estimate_number} <span className="text-[--steel]">v{est.version}</span>
          </span>
          <div className="flex items-center gap-2">
            {est.selling_price != null && <span className="text-[--steel]">₹{est.selling_price.toLocaleString('en-IN')}</span>}
            <Badge tone={ESTIMATE_STATUS_TONE[est.status]}>{est.status}</Badge>
          </div>
        </div>
      ))}
      <button
        onClick={() => createVersion(latest.id)}
        disabled={isRevising}
        className="text-[12px] text-[--navy] hover:underline disabled:opacity-50"
      >
        {isRevising ? 'Creating…' : '+ New version'}
      </button>
    </div>
  );
}

export function LeadBoqEstimateSection({ leadId }: LeadBoqEstimateSectionProps) {
  const { data: boqs, isLoading } = useGetBoqsForLeadQuery(leadId);
  const [expandedBoqId, setExpandedBoqId] = useState<number | null>(null);

  return (
    <div className="bg-white border border-[--line] rounded-xl p-5">
      {isLoading && <p className="text-sm text-[--steel]">Loading BOQs…</p>}
      {!isLoading && boqs?.length === 0 && <EmptyState title="No BOQs for this lead yet." />}

      <div className="space-y-2">
        {boqs?.map((boq) => {
          const isExpanded = expandedBoqId === boq.id;
          return (
            <div key={boq.id} className="border border-[--line] rounded-lg p-3">
              <button
                onClick={() => setExpandedBoqId(isExpanded ? null : boq.id)}
                className="w-full flex items-center justify-between text-left"
              >
                <div>
                  <p className="text-[13px] font-medium text-[--ink]">{boq.boq_number}</p>
                  {boq.total_amount != null && (
                    <p className="text-[12px] text-[--steel] mt-0.5">₹{boq.total_amount.toLocaleString('en-IN')}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone="navy">{boq.status}</Badge>
                  <span className="text-[--steel] text-xs">{isExpanded ? '▲' : '▼'}</span>
                </div>
              </button>
              {isExpanded && <EstimateVersions boqId={boq.id} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}