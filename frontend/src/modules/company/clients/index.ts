// api
export { clientApi } from './api/clientApi';
export {
  useGetClientsQuery,
  useGetClientQuery,
  useCreateClientMutation,
  useUpdateClientMutation,
  useDeleteClientMutation,
  useGetClientContactsQuery,
  useCreateClientContactMutation,
  useUpdateClientContactMutation,
  useDeleteClientContactMutation,
} from './api/clientApi';

// hooks
export { useClientPermissions } from './hooks/useClientPermissions';
export { useClientDetails } from './hooks/useClientDetails';

// store
export { clientUiReducer, setSearch, setStatusFilter, setClientTypeFilter, setPage, resetFilters } from './store/clientUiSlice';

// components
export { ClientForm } from './components/ClientForm';
export { ClientList } from './components/ClientList';
export { ClientContactForm } from './components/ClientContactForm';
export { ClientBasicInfoTab } from './components/tabs/ClientBasicInfoTab';
export { ClientContactsTab } from './components/tabs/ClientContactsTab';
export { PlaceholderTab } from './components/tabs/PlaceholderTab';

// pages
export { ClientsPage } from './pages/ClientsPage';
export { ClientDetailsPage } from './pages/ClientDetailsPage';

// types
export type {
  Client,
  ClientContact,
  ClientStatus,
  ContactStatus,
  PreferredContactMethod,
  ClientListParams,
  ClientListResponse,
  CreateClientPayload,
  UpdateClientPayload,
  CreateClientContactPayload,
  UpdateClientContactPayload,
} from './types/client.types';
