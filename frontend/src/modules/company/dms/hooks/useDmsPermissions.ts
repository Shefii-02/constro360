import { useFeatureFlag } from '../../shared/hooks/useFeatureFlag';

export function useDmsPermissions() {
  return {
    canViewDocuments: useFeatureFlag('DMS', 'DMS.DOCUMENT_STORAGE', 'DMS.DOCUMENT_STORAGE.view'),
    canUploadDocument: useFeatureFlag('DMS', 'DMS.DOCUMENT_STORAGE', 'DMS.DOCUMENT_STORAGE.create'),
    canManageVersions: useFeatureFlag('DMS', 'DMS.WORKFLOW_MANAGEMENT', 'DMS.WORKFLOW_MANAGEMENT.create'),
    canManageContracts: useFeatureFlag('DMS', 'DMS.CONTRACT_MANAGEMENT', 'DMS.CONTRACT_MANAGEMENT.create'),
  };
}
