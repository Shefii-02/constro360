import { useFeatureFlag } from '../../shared/hooks/useFeatureFlag';

export function useLabourPermissions() {
  return {
    canViewLabourers: useFeatureFlag('LABOUR', 'LABOUR.LABOUR_REGISTRATION', 'LABOUR.LABOUR_REGISTRATION.view'),
    canRegisterLabourer: useFeatureFlag('LABOUR', 'LABOUR.LABOUR_REGISTRATION', 'LABOUR.LABOUR_REGISTRATION.create'),
    canMarkAttendance: useFeatureFlag('LABOUR', 'LABOUR.ATTENDANCE_TRACKING', 'LABOUR.ATTENDANCE_TRACKING.create'),
    canRecordOutput: useFeatureFlag('LABOUR', 'LABOUR.PRODUCTIVITY_TRACKING', 'LABOUR.PRODUCTIVITY_TRACKING.create'),
    canManageWages: useFeatureFlag('LABOUR', 'LABOUR.PAYROLL_SUPPORT', 'LABOUR.PAYROLL_SUPPORT.create'),
  };
}
