import { useFeatureFlag } from '../../shared/hooks/useFeatureFlag';

export function usePlatformPermissions() {
  return {
    canViewAuditLogs: useFeatureFlag('PLATFORM', 'PLATFORM.SECURITY', 'PLATFORM.SECURITY.view'),
    canManageIntegrations: useFeatureFlag('PLATFORM', 'PLATFORM.INTEGRATION', 'PLATFORM.INTEGRATION.create'),
  };
}
