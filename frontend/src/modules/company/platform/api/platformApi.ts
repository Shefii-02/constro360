import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { AuditLogEntry, Integration, ConnectIntegrationPayload, PaginatedResponse } from '../types/platform.types';

export const platformApi = createApi({
  reducerPath: 'platformApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/platform`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['AuditLog', 'Integration'],
  endpoints: (builder) => ({
    getAuditLogsForEntity: builder.query<PaginatedResponse<AuditLogEntry>, { entity_type: string; entity_id: number }>({
      query: (params) => ({ url: '/audit-logs', params }),
      providesTags: [{ type: 'AuditLog', id: 'LIST' }],
    }),

    connectIntegration: builder.mutation<Integration, ConnectIntegrationPayload>({
      query: (body) => ({ url: '/integrations', method: 'POST', body }),
      invalidatesTags: [{ type: 'Integration', id: 'LIST' }],
    }),

    disconnectIntegration: builder.mutation<Integration, number>({
      query: (id) => ({ url: `/integrations/${id}/disconnect`, method: 'PATCH' }),
      invalidatesTags: [{ type: 'Integration', id: 'LIST' }],
    }),
  }),
});

export const {
  useGetAuditLogsForEntityQuery,
  useConnectIntegrationMutation,
  useDisconnectIntegrationMutation,
} = platformApi;
