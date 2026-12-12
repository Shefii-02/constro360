import { useFeatureFlag } from '../../shared/hooks/useFeatureFlag';

export function useAnalyticsPermissions() {
  return {
    canViewProjectAnalytics: useFeatureFlag('ANALYTICS', 'ANALYTICS.PROJECT_ANALYTICS', 'ANALYTICS.PROJECT_ANALYTICS.view'),
    canViewInventoryAnalytics: useFeatureFlag('ANALYTICS', 'ANALYTICS.INVENTORY_ANALYTICS', 'ANALYTICS.INVENTORY_ANALYTICS.view'),
  };
}
