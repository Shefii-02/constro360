import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { ProjectProgress, BudgetVsActual, ResourceUtilization, TurnoverRow, ReorderAlertRow, SlowMovingRow } from '../types/analytics.types';

export const analyticsApi = createApi({
  reducerPath: 'analyticsApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/analytics/projects`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  endpoints: (builder) => ({
    getProjectProgress: builder.query<ProjectProgress, number>({
      query: (projectId) => `/${projectId}/progress`,
    }),

    getBudgetVsActual: builder.query<BudgetVsActual, number>({
      query: (projectId) => `/${projectId}/budget-vs-actual`,
    }),

    getResourceUtilization: builder.query<ResourceUtilization, number>({
      query: (projectId) => `/${projectId}/resource-utilization`,
    }),

    getInventoryTurnover: builder.query<TurnoverRow[], { projectId: number; from_date: string; to_date: string }>({
      query: ({ projectId, ...params }) => ({ url: `/${projectId}/inventory-turnover`, params }),
    }),

    getReorderAlerts: builder.query<ReorderAlertRow[], number>({
      query: (projectId) => `/${projectId}/reorder-alerts`,
    }),

    getSlowMovingStock: builder.query<SlowMovingRow[], { projectId: number; days?: number }>({
      query: ({ projectId, days }) => ({ url: `/${projectId}/slow-moving-stock`, params: { days } }),
    }),
  }),
});

export const {
  useGetProjectProgressQuery,
  useGetBudgetVsActualQuery,
  useGetResourceUtilizationQuery,
  useGetInventoryTurnoverQuery,
  useGetReorderAlertsQuery,
  useGetSlowMovingStockQuery,
} = analyticsApi;
