import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type {
  ClientAddress, ClientAddressPayload, ClientCommunication, ClientDocument, ClientOverview, CommunicationPayload,
  Client,
  ClientContact,
  ClientListParams,
  ClientListResponse,
  CreateClientContactPayload,
  CreateClientPayload,
  UpdateClientContactPayload,
  UpdateClientPayload,
} from '../types/client.types';

export const clientApi = createApi({
  reducerPath: 'clientApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/crm`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['Client', 'ClientContact', 'ClientRel'],
  endpoints: (builder) => ({
    getClients: builder.query<ClientListResponse, ClientListParams | void>({
      query: (params) => ({ url: '/clients', params: params ?? {} }),
      providesTags: (result) =>
        result
          ? [...result.data.map((c) => ({ type: 'Client' as const, id: c.id })), { type: 'Client' as const, id: 'LIST' }]
          : [{ type: 'Client' as const, id: 'LIST' }],
    }),

    getClient: builder.query<Client, number>({
      query: (id) => `/clients/${id}`,
      transformResponse: (r: { data: Client }) => r.data,
      providesTags: (_result, _error, id) => [{ type: 'Client', id }],
    }),

    createClient: builder.mutation<Client, CreateClientPayload>({
      query: (body) => ({ url: '/clients', method: 'POST', body }),
      transformResponse: (r: { data: Client }) => r.data,
      invalidatesTags: [{ type: 'Client', id: 'LIST' }],
    }),

    updateClient: builder.mutation<Client, { id: number; data: UpdateClientPayload }>({
      query: ({ id, data }) => ({ url: `/clients/${id}`, method: 'PUT', body: data }),
      transformResponse: (r: { data: Client }) => r.data,
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Client', id },
        { type: 'Client', id: 'LIST' },
        'ClientRel',
      ],
    }),

    deleteClient: builder.mutation<void, number>({
      query: (id) => ({ url: `/clients/${id}`, method: 'DELETE' }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Client', id },
        { type: 'Client', id: 'LIST' },
      ],
    }),

    getClientContacts: builder.query<ClientContact[], number>({
      query: (clientId) => `/clients/${clientId}`,
      transformResponse: (r: { data: Client }) => r.data.contacts ?? [],
      providesTags: (result, _error, clientId) =>
        result
          ? [
              ...result.map((c) => ({ type: 'ClientContact' as const, id: c.id })),
              { type: 'ClientContact' as const, id: `LIST-${clientId}` },
            ]
          : [{ type: 'ClientContact' as const, id: `LIST-${clientId}` }],
    }),

    createClientContact: builder.mutation<ClientContact, { clientId: number; data: CreateClientContactPayload }>({
      query: ({ clientId, data }) => ({ url: `/clients/${clientId}/contacts`, method: 'POST', body: data }),
      transformResponse: (r: { data: ClientContact }) => r.data,
      invalidatesTags: (_result, _error, { clientId }) => [{ type: 'ClientContact', id: `LIST-${clientId}` }, { type: 'Client', id: clientId }, 'ClientRel'],
    }),

    updateClientContact: builder.mutation<
      ClientContact,
      { clientId: number; contactId: number; data: UpdateClientContactPayload }
    >({
      query: ({ clientId, contactId, data }) => ({
        url: `/clients/${clientId}/contacts/${contactId}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (_result, _error, { clientId, contactId }) => [
        { type: 'ClientContact', id: contactId },
        { type: 'ClientContact', id: `LIST-${clientId}` },
        { type: 'Client', id: clientId },
        'ClientRel',
      ],
    }),

    deleteClientContact: builder.mutation<void, { clientId: number; contactId: number }>({
      query: ({ clientId, contactId }) => ({ url: `/clients/${clientId}/contacts/${contactId}`, method: 'DELETE' }),
      invalidatesTags: (_result, _error, { clientId, contactId }) => [
        { type: 'ClientContact', id: contactId },
        { type: 'ClientContact', id: `LIST-${clientId}` },
        { type: 'Client', id: clientId },
        'ClientRel',
      ],
    }),

    setClientStatus: builder.mutation<void, { id: number; status: 'active' | 'inactive' | 'blacklisted' }>({
      query: ({ id, status }) => ({ url: `/clients/${id}/status`, method: 'PATCH', body: { status } }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Client', id }, { type: 'Client', id: 'LIST' }],
    }),

    getClientOverview: builder.query<ClientOverview, number>({
      query: (id) => `/clients/${id}/overview`,
      transformResponse: (r: { data: ClientOverview }) => r.data,
      providesTags: ['ClientRel'],
    }),

    getClientAddresses: builder.query<ClientAddress[], number>({
      query: (id) => `/clients/${id}/addresses`,
      transformResponse: (r: { data: ClientAddress[] }) => r.data,
      providesTags: ['ClientRel'],
    }),
    saveClientAddress: builder.mutation<void, { clientId: number; addressId?: number; data: Partial<ClientAddressPayload> }>({
      query: ({ clientId, addressId, data }) => ({
        url: addressId ? `/clients/${clientId}/addresses/${addressId}` : `/clients/${clientId}/addresses`,
        method: addressId ? 'PUT' : 'POST', body: data,
      }),
      invalidatesTags: ['ClientRel'],
    }),
    deleteClientAddress: builder.mutation<void, { clientId: number; addressId: number }>({
      query: ({ clientId, addressId }) => ({ url: `/clients/${clientId}/addresses/${addressId}`, method: 'DELETE' }),
      invalidatesTags: ['ClientRel'],
    }),

    getClientDocuments: builder.query<ClientDocument[], number>({
      query: (id) => `/clients/${id}/documents`,
      transformResponse: (r: { data: ClientDocument[] }) => r.data,
      providesTags: ['ClientRel'],
    }),
    uploadClientDocument: builder.mutation<void, { clientId: number; form: FormData }>({
      query: ({ clientId, form }) => ({ url: `/clients/${clientId}/documents`, method: 'POST', body: form, formData: true }),
      invalidatesTags: ['ClientRel'],
    }),
    deleteClientDocument: builder.mutation<void, { clientId: number; documentId: number }>({
      query: ({ clientId, documentId }) => ({ url: `/clients/${clientId}/documents/${documentId}`, method: 'DELETE' }),
      invalidatesTags: ['ClientRel'],
    }),

    getClientCommunications: builder.query<ClientCommunication[], number>({
      query: (id) => `/clients/${id}/communications`,
      transformResponse: (r: { data: ClientCommunication[] }) => r.data,
      providesTags: ['ClientRel'],
    }),
    logClientCommunication: builder.mutation<void, { clientId: number; data: CommunicationPayload }>({
      query: ({ clientId, data }) => ({ url: `/clients/${clientId}/communications`, method: 'POST', body: data }),
      invalidatesTags: ['ClientRel'],
    }),
    deleteClientCommunication: builder.mutation<void, { clientId: number; logId: number }>({
      query: ({ clientId, logId }) => ({ url: `/clients/${clientId}/communications/${logId}`, method: 'DELETE' }),
      invalidatesTags: ['ClientRel'],
    }),
  }),
});

export const {
  useSetClientStatusMutation,
  useGetClientOverviewQuery,
  useGetClientAddressesQuery,
  useSaveClientAddressMutation,
  useDeleteClientAddressMutation,
  useGetClientDocumentsQuery,
  useUploadClientDocumentMutation,
  useDeleteClientDocumentMutation,
  useGetClientCommunicationsQuery,
  useLogClientCommunicationMutation,
  useDeleteClientCommunicationMutation,
  useGetClientsQuery,
  useGetClientQuery,
  useCreateClientMutation,
  useUpdateClientMutation,
  useDeleteClientMutation,
  useGetClientContactsQuery,
  useCreateClientContactMutation,
  useUpdateClientContactMutation,
  useDeleteClientContactMutation,
} = clientApi;
