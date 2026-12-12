import { useState } from 'react';
import { ProposalList } from '../components/ProposalList';
import { ProposalForm } from '../components/ProposalForm';
import { useProposalPermissions } from '../hooks/useProposalPermissions';
import { Button, NotAvailableState, PageHeader } from '../../shared/components/ui';

export function ProposalsPage({ leadId }: { leadId: number }) {
  const { canViewProposals, canCreateProposal } = useProposalPermissions();
  const [showForm, setShowForm] = useState(false);

  if (!canViewProposals) return <NotAvailableState feature="Proposal Management" />;

  return (
    <div className="p-6 lg:p-8 space-y-5 ">
      <PageHeader
        title="Proposals"
        subtitle="Draft and send proposals for this lead."
        action={
          canCreateProposal && (
            <Button variant={showForm ? 'secondary' : 'primary'} onClick={() => setShowForm((v) => !v)}>
              {showForm ? 'Close' : 'New Proposal'}
            </Button>
          )
        }
      />

      {showForm && canCreateProposal && <ProposalForm leadId={leadId} onCreated={() => setShowForm(false)} />}

      <ProposalList leadId={leadId} />
    </div>
  );
}
