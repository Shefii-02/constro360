import { useFeatureFlag } from '../../shared/hooks/useFeatureFlag';

export function useApprovalPermissions() {
  return {
    canConfigureWorkflows: useFeatureFlag('APPROVAL_WORKFLOW', 'APPROVAL_WORKFLOW.ADVANCED_WORKFLOW', 'APPROVAL_WORKFLOW.ADVANCED_WORKFLOW.configure'),
    canSubmitForApproval: useFeatureFlag('APPROVAL_WORKFLOW', 'APPROVAL_WORKFLOW.BASIC_WORKFLOW', 'APPROVAL_WORKFLOW.BASIC_WORKFLOW.create'),
    canActOnApproval: useFeatureFlag('APPROVAL_WORKFLOW', 'APPROVAL_WORKFLOW.BASIC_WORKFLOW', 'APPROVAL_WORKFLOW.BASIC_WORKFLOW.act'),
  };
}
