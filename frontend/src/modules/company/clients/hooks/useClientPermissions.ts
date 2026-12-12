import { useFeatureFlag } from '../../shared/hooks/useFeatureFlag';

export function useClientPermissions() {
  const canUseClientProfiles = useFeatureFlag('CRM', 'CRM.CLIENT_PROFILES');
  return {
    canViewClients: canUseClientProfiles,
    canCreateClient: canUseClientProfiles,
    canEditClient: canUseClientProfiles,
    canDeleteClient: canUseClientProfiles,
    canManageContacts: canUseClientProfiles,
  };
}
