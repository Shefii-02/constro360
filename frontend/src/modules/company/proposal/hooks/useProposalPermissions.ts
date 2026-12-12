import { useFeatureFlag } from '../../shared/hooks/useFeatureFlag';

export function useProposalPermissions() {
  return {
    canViewProposals: useFeatureFlag('PROPOSAL', 'PROPOSAL.PROPOSAL_GENERATION', 'PROPOSAL.PROPOSAL_GENERATION.view'),
    canCreateProposal: useFeatureFlag('PROPOSAL', 'PROPOSAL.PROPOSAL_GENERATION', 'PROPOSAL.PROPOSAL_GENERATION.create'),
    canSendProposal: useFeatureFlag('PROPOSAL', 'PROPOSAL.PROPOSAL_GENERATION', 'PROPOSAL.PROPOSAL_GENERATION.edit'),
    canCreateRevision: useFeatureFlag('PROPOSAL', 'PROPOSAL.REVISION_MANAGEMENT', 'PROPOSAL.REVISION_MANAGEMENT.create'),
    canRecordApproval: useFeatureFlag('PROPOSAL', 'PROPOSAL.CLIENT_APPROVAL', 'PROPOSAL.CLIENT_APPROVAL.create'),
  };
}
