import { useFeatureFlag } from '../../shared/hooks/useFeatureFlag';

export function useExecutiveBiPermissions() {
  return {
    canViewCeoDashboard: useFeatureFlag('EXECUTIVE_BI', 'EXECUTIVE_BI.CEO_DASHBOARD', 'EXECUTIVE_BI.CEO_DASHBOARD.view'),
    canViewCfoDashboard: useFeatureFlag('EXECUTIVE_BI', 'EXECUTIVE_BI.CFO_DASHBOARD', 'EXECUTIVE_BI.CFO_DASHBOARD.view'),
    canViewOpsDashboard: useFeatureFlag('EXECUTIVE_BI', 'EXECUTIVE_BI.OPERATIONS_DASHBOARD', 'EXECUTIVE_BI.OPERATIONS_DASHBOARD.view'),
    canViewAiAlerts: useFeatureFlag('EXECUTIVE_BI', 'EXECUTIVE_BI.AI_DASHBOARD', 'EXECUTIVE_BI.AI_DASHBOARD.view'),
  };
}
