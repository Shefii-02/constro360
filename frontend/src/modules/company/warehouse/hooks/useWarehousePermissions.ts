import { useFeatureFlag } from '../../shared/hooks/useFeatureFlag';

export function useWarehousePermissions() {
  return {
    canViewStructure: useFeatureFlag('WAREHOUSE', 'WAREHOUSE.WAREHOUSE_STRUCTURE', 'WAREHOUSE.WAREHOUSE_STRUCTURE.view'),
    canManageStructure: useFeatureFlag('WAREHOUSE', 'WAREHOUSE.WAREHOUSE_STRUCTURE', 'WAREHOUSE.WAREHOUSE_STRUCTURE.create'),
    canViewOperations: useFeatureFlag('WAREHOUSE', 'WAREHOUSE.WAREHOUSE_OPERATIONS', 'WAREHOUSE.WAREHOUSE_OPERATIONS.view'),
    canOperate: useFeatureFlag('WAREHOUSE', 'WAREHOUSE.WAREHOUSE_OPERATIONS', 'WAREHOUSE.WAREHOUSE_OPERATIONS.create'),
    canAdjust: useFeatureFlag('WAREHOUSE', 'WAREHOUSE.WAREHOUSE_OPERATIONS', 'WAREHOUSE.WAREHOUSE_OPERATIONS.approve'),
    canViewTransfers: useFeatureFlag('WAREHOUSE', 'WAREHOUSE.TRANSFERS', 'WAREHOUSE.TRANSFERS.view'),
    canRequestTransfer: useFeatureFlag('WAREHOUSE', 'WAREHOUSE.TRANSFERS', 'WAREHOUSE.TRANSFERS.create'),
    canApproveTransfer: useFeatureFlag('WAREHOUSE', 'WAREHOUSE.TRANSFERS', 'WAREHOUSE.TRANSFERS.approve'),
    canViewMonitoring: useFeatureFlag('WAREHOUSE', 'WAREHOUSE.WAREHOUSE_MONITORING', 'WAREHOUSE.WAREHOUSE_MONITORING.view'),
    canCount: useFeatureFlag('WAREHOUSE', 'WAREHOUSE.WAREHOUSE_MONITORING', 'WAREHOUSE.WAREHOUSE_MONITORING.create'),
    canPostCount: useFeatureFlag('WAREHOUSE', 'WAREHOUSE.WAREHOUSE_MONITORING', 'WAREHOUSE.WAREHOUSE_MONITORING.approve'),
  };
}
