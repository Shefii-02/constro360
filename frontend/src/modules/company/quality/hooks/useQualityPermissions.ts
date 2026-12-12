import { useFeatureFlag } from '../../shared/hooks/useFeatureFlag';

export function useQualityPermissions() {
  return {
    canViewInspections: useFeatureFlag('QUALITY', 'QUALITY.INSPECTION_MANAGEMENT', 'QUALITY.INSPECTION_MANAGEMENT.view'),
    canScheduleInspection: useFeatureFlag('QUALITY', 'QUALITY.INSPECTION_MANAGEMENT', 'QUALITY.INSPECTION_MANAGEMENT.create'),
    canCompleteInspection: useFeatureFlag('QUALITY', 'QUALITY.QUALITY_CONTROL', 'QUALITY.QUALITY_CONTROL.create'),
    canManageCorrectiveActions: useFeatureFlag('QUALITY', 'QUALITY.QUALITY_CONTROL', 'QUALITY.QUALITY_CONTROL.edit'),
  };
}
