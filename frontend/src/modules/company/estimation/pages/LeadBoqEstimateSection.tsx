import { useState } from 'react';
import { BoqBuilder } from '../components/BoqBuilder';
import { EstimateBuilder } from '../components/EstimateBuilder';
import { VendorRateComparison } from '../components/VendorRateComparison';
import { CostAnalytics } from '../components/CostAnalytics';
import { ProposalFromEstimate } from '../components/ProposalFromEstimate';
import { useListBoqsQuery, useListEstimatesQuery } from '../api/estimationApi';

interface Props {
  leadId: number;
}

export function LeadBoqEstimateSection({ leadId }: Props) {
  const [tab, setTab] = useState<'boq' | 'estimate' | 'vendors' | 'analytics' | 'proposal'>('boq');

  const { data: boqs } = useListBoqsQuery({ opportunity_id: leadId });
  const boq = boqs?.data?.[0];

  const { data: estimates } = useListEstimatesQuery({ opportunity_id: leadId });
  const approvedEstimate = estimates?.data?.find(
    (e) => e.status === 'approved',
  ) ?? estimates?.data?.[0];

  if (!boq) {
    return (
      <div className="rounded-xl border p-6">
        <h2 className="text-lg font-semibold">BOQ Required</h2>
        <p className="mt-1 text-sm text-[--steel]">
          Create the BOQ first, then build the estimate from the BOQ.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex gap-2 border-b">
        {[
          ['boq', 'BOQ'],
          ['estimate', 'Estimate'],
          ['vendors', 'Vendor Rates'],
          ['analytics', 'Analytics'],
          ['proposal', 'Proposal'],
        ].map(([value, label]) => (
          <button
            key={value}
            onClick={() => setTab(value as typeof tab)}
            className={`px-4 py-2 ${
              tab === value
                ? 'border-b-2 border-[--navy] font-semibold'
                : 'text-[--steel]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'boq' && <BoqBuilder boqId={boq.id} />}

      {tab === 'estimate' && (
        <EstimateBuilder
          opportunityId={leadId}
          boqId={boq.id}
          onSaved={() => setTab('analytics')}
        />
      )}

      {tab === 'vendors' && (
        <VendorRateComparison boqId={boq.id} />
      )}

      {tab === 'analytics' && approvedEstimate && (
        <CostAnalytics estimateId={approvedEstimate.id} />
      )}

      {tab === 'proposal' && approvedEstimate && (
        <ProposalFromEstimate estimateId={approvedEstimate.id} />
      )}

      {tab === 'proposal' && !approvedEstimate && (
        <div className="rounded-xl border p-5 text-sm">
          The estimate must be approved before generating the client proposal.
        </div>
      )}
    </div>
  );
}
