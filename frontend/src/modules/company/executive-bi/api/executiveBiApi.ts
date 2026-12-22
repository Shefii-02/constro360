import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { ExecutiveOverview, HomeDashboard, CeoSummary, CfoSummary, OperationsSummary, AiAlert } from '../types/executive-bi.types';

export const executiveBiApi = createApi({
  reducerPath: 'executiveBiApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/executive-bi`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['AiAlert'],
  endpoints: (builder) => ({
    getCeoDashboard: builder.query<CeoSummary, void>({
      query: () => '/dashboard/ceo',
    }),
    getExecutiveOverview: builder.query<{ data: ExecutiveOverview }, { project_id?: number; months?: number } | void>({
      query: (p) => ({ url: '/dashboard/overview', params: Object.fromEntries(Object.entries(p ?? {}).filter(([, v]) => v !== undefined)) }),
      providesTags: [{ type: 'AiAlert', id: 'LIST' }],
    }),
    getHomeDashboard: builder.query<{ data: HomeDashboard }, void>({
      query: () => '/dashboard/home',
    }),
    getCfoDashboard: builder.query<CfoSummary, void>({
      query: () => '/dashboard/cfo',
    }),
    getOperationsDashboard: builder.query<OperationsSummary, void>({
      query: () => '/dashboard/operations',
    }),

    getAiAlerts: builder.query<{ data: AiAlert[] }, { project_id?: number; severity?: string } | void>({
      query: (filters) => ({ url: '/alerts', params: filters ?? {} }),
      providesTags: [{ type: 'AiAlert', id: 'LIST' }],
    }),

    resolveAiAlert: builder.mutation<AiAlert, number>({
      query: (id) => ({ url: `/alerts/${id}/resolve`, method: 'PATCH' }),
      invalidatesTags: [{ type: 'AiAlert', id: 'LIST' }],
    }),
  }),
});

export const {
  useGetCeoDashboardQuery,
  useGetExecutiveOverviewQuery,
  useGetHomeDashboardQuery,
  useGetCfoDashboardQuery,
  useGetOperationsDashboardQuery,
  useGetAiAlertsQuery,
  useResolveAiAlertMutation,
} = executiveBiApi;
