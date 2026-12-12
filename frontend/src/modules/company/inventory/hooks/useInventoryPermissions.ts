import { useFeatureFlag } from '../../shared/hooks/useFeatureFlag';

export function useInventoryPermissions() {
  return {
    canViewMaterials: useFeatureFlag('INVENTORY', 'INVENTORY.MATERIAL_MASTER', 'INVENTORY.MATERIAL_MASTER.view'),
    canCreateMaterial: useFeatureFlag('INVENTORY', 'INVENTORY.MATERIAL_MASTER', 'INVENTORY.MATERIAL_MASTER.create'),
    canViewSiteInventory: useFeatureFlag('INVENTORY', 'INVENTORY.SITE_INVENTORY', 'INVENTORY.SITE_INVENTORY.view'),
    canRecordStock: useFeatureFlag('INVENTORY', 'INVENTORY.SITE_INVENTORY', 'INVENTORY.SITE_INVENTORY.create'),
  };
}
