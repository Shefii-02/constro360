import { useFeatureFlag } from '../../shared/hooks/useFeatureFlag';

export function useMobilePermissions() {
  return {
    canSubmitDpr: useFeatureFlag('MOBILE', 'MOBILE.SITE_ENGINEER_APP', 'MOBILE.SITE_ENGINEER_APP.create'),
    canUseOfflineSync: useFeatureFlag('MOBILE', 'MOBILE.OFFLINE_SYNC', 'MOBILE.OFFLINE_SYNC.create'),
  };
}
