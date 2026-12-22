import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { Assignable, Branch, BranchDetail, Entity, GroupDashboard, Pnl, Profitability, Trend } from '../types/branch.types';

const clean = (p: object | void) => Object.fromEntries(Object.entries(p ?? {}).filter(([, v]) => v !== undefined && v !== '' && v !== null));
type Range = { from?: string; to?: string } | void;

export const branchApi = createApi({
  reducerPath: 'branchApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/branches`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      headers.set('Accept', 'application/json');
      return headers;
    },
  }),
  tagTypes: ['Branch', 'Report', 'Assign'],
  endpoints: (b) => ({
    getBranches: b.query<{ data: Branch[]; unassigned: number[] | Record<string, number> | null }, void>({ query: () => '/', providesTags: ['Branch'] }),
    getMyBranches: b.query<{ data: { id: number; code: string; name: string; is_default: boolean | 0 | 1 }[] }, void>({ query: () => '/mine', providesTags: ['Branch'] }),
    getBranch: b.query<{ data: BranchDetail }, number>({ query: (id) => `/${id}`, providesTags: ['Branch', 'Assign'] }),
    saveBranch: b.mutation<void, { id?: number; data: Partial<Branch> }>({ query: ({ id, data }) => ({ url: id ? `/${id}` : '/', method: id ? 'PUT' : 'POST', body: data }), invalidatesTags: ['Branch', 'Report'] }),
    deleteBranch: b.mutation<void, number>({ query: (id) => ({ url: `/${id}`, method: 'DELETE' }), invalidatesTags: ['Branch', 'Report'] }),
    getAllUsers: b.query<{ data: { id: number; name: string; email: string; branches: string[] }[] }, void>({ query: () => '/users', providesTags: ['Branch'] }),
    addBranchUsers: b.mutation<void, { id: number; user_ids: number[]; is_default?: boolean }>({ query: ({ id, ...body }) => ({ url: `/${id}/users`, method: 'POST', body }), invalidatesTags: ['Branch'] }),
    removeBranchUser: b.mutation<void, { id: number; userId: number }>({ query: ({ id, userId }) => ({ url: `/${id}/users/${userId}`, method: 'DELETE' }), invalidatesTags: ['Branch'] }),
    setDefaultBranch: b.mutation<void, { id: number; userId: number }>({ query: ({ id, userId }) => ({ url: `/${id}/users/${userId}/default`, method: 'PATCH' }), invalidatesTags: ['Branch'] }),

    getAssignable: b.query<{ data: Assignable[] }, { entity: Entity; branch_id?: number | 'none'; search?: string }>({ query: (p) => ({ url: '/assignable', params: clean(p) }), providesTags: ['Assign'] }),
    assignRecords: b.mutation<{ data: { updated: number } }, { entity: Entity; ids: number[]; branch_id: number | null }>({ query: (body) => ({ url: '/assign', method: 'POST', body }), invalidatesTags: ['Assign', 'Branch', 'Report'] }),

    getGroupDashboard: b.query<{ data: GroupDashboard }, Range>({ query: (p) => ({ url: '/report/dashboard', params: clean(p) }), providesTags: ['Report', 'Branch'] }),
    getBranchTrend: b.query<{ data: Trend }, { months?: number } | void>({ query: (p) => ({ url: '/report/trend', params: clean(p) }), providesTags: ['Report'] }),
    getBranchPnl: b.query<{ data: Pnl }, Range>({ query: (p) => ({ url: '/report/pnl', params: clean(p) }), providesTags: ['Report'] }),
    getProfitability: b.query<{ data: Profitability }, Range>({ query: (p) => ({ url: '/report/profitability', params: clean(p) }), providesTags: ['Report'] }),
  }),
});

export const {
  useGetBranchesQuery, useGetMyBranchesQuery, useGetBranchQuery, useSaveBranchMutation, useDeleteBranchMutation, useGetAllUsersQuery, useAddBranchUsersMutation, useRemoveBranchUserMutation, useSetDefaultBranchMutation,
  useGetAssignableQuery, useAssignRecordsMutation, useGetGroupDashboardQuery, useGetBranchTrendQuery, useGetBranchPnlQuery, useGetProfitabilityQuery,
} = branchApi;
