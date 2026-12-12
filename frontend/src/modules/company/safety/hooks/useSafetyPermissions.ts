import { useFeatureFlag } from '../../shared/hooks/useFeatureFlag';

export function useSafetyPermissions() {
  return {
    canViewSiteSafety: useFeatureFlag('SAFETY', 'SAFETY.SITE_SAFETY', 'SAFETY.SITE_SAFETY.view'),
    canManageSiteSafety: useFeatureFlag('SAFETY', 'SAFETY.SITE_SAFETY', 'SAFETY.SITE_SAFETY.create'),
    canViewIncidents: useFeatureFlag('SAFETY', 'SAFETY.INCIDENT_MANAGEMENT', 'SAFETY.INCIDENT_MANAGEMENT.view'),
    canReportIncident: useFeatureFlag('SAFETY', 'SAFETY.INCIDENT_MANAGEMENT', 'SAFETY.INCIDENT_MANAGEMENT.create'),
    canInvestigate: useFeatureFlag('SAFETY', 'SAFETY.INCIDENT_MANAGEMENT', 'SAFETY.INCIDENT_MANAGEMENT.approve'),
    canViewCompliance: useFeatureFlag('SAFETY', 'SAFETY.COMPLIANCE', 'SAFETY.COMPLIANCE.view'),
    canManageCompliance: useFeatureFlag('SAFETY', 'SAFETY.COMPLIANCE', 'SAFETY.COMPLIANCE.create'),
  };
}
