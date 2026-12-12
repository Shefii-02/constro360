import { useGetClientQuery } from '../api/clientApi';
import { useClientPermissions } from './useClientPermissions';

/**
 * Everything a client details screen needs in one call: the record, its
 * loading/error state, and the permission flags that gate its action buttons.
 */
export function useClientDetails(clientId: number) {
  const { data: client, isLoading, isFetching, error, refetch } = useGetClientQuery(clientId, {
    skip: !clientId,
  });
  const permissions = useClientPermissions();

  const displayName = client?.name || 'Client';

  return {
    client,
    displayName,
    isLoading,
    isFetching,
    error,
    refetch,
    ...permissions,
  };
}
