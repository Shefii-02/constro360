import { useFeatureFlag } from '../../shared/hooks/useFeatureFlag';

export function useEquipmentOpsPermissions() {
  return {
    canViewOps: useFeatureFlag('EQUIPMENT', 'EQUIPMENT.OPERATIONS_TRACKING', 'EQUIPMENT.OPERATIONS_TRACKING.view'),
    canLog: useFeatureFlag('EQUIPMENT', 'EQUIPMENT.OPERATIONS_TRACKING', 'EQUIPMENT.OPERATIONS_TRACKING.create'),
    canViewMaintenance: useFeatureFlag('EQUIPMENT', 'EQUIPMENT.MAINTENANCE_MANAGEMENT', 'EQUIPMENT.MAINTENANCE_MANAGEMENT.view'),
    canMaintain: useFeatureFlag('EQUIPMENT', 'EQUIPMENT.MAINTENANCE_MANAGEMENT', 'EQUIPMENT.MAINTENANCE_MANAGEMENT.create'),
    canViewCosts: useFeatureFlag('EQUIPMENT', 'EQUIPMENT.COST_MONITORING', 'EQUIPMENT.COST_MONITORING.view'),
  };
}
