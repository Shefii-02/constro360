import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type {
  ApprovalDashboard, ApprovalDetail, ApprovalMeta, ApprovalRow, Candidate, Delegation, RefType, ResolvedWorkflow, Workflow, WorkflowPayload,
} from '../types/approval.types';

const clean = (p: object | void) => Object.fromEntries(Object.entries(p ?? {}).filter(([, v]) => v !== undefined && v !== '' && v !== null));

export const approvalApi = createApi({
  reducerPath: 'approvalApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/approval-workflows`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      headers.set('Accept', 'application/json');
      return headers;
    },
  }),
  tagTypes: ['Approval', 'Workflow', 'Delegation'],
  endpoints: (b) => ({
    getApprovalDashboard: b.query<{ data: ApprovalDashboard }, void>({ query: () => '/dashboard', providesTags: ['Approval'] }),
    getApprovalInbox: b.query<{ data: ApprovalRow[] }, { scope?: 'waiting' | 'mine' | 'all'; status?: string; type?: string; search?: string } | void>({
      query: (p) => ({ url: '/inbox', params: clean(p) }), providesTags: ['Approval'],
    }),
    getApprovalRequest: b.query<{ data: ApprovalDetail }, number>({ query: (id) => `/requests/${id}`, providesTags: ['Approval'] }),
    getCandidates: b.query<{ data: Candidate[] }, RefType>({ query: (type) => ({ url: '/candidates', params: { type } }), providesTags: ['Approval'] }),
    resolveWorkflow: b.query<{ data: ResolvedWorkflow | null }, { type: RefType; amount?: number | null; project_id?: number | null }>({
      query: (p) => ({ url: '/resolve', params: clean(p) }), providesTags: ['Workflow'],
    }),
    submitApproval: b.mutation<void, { reference_type: RefType; reference_id: number; workflow_id?: number; reason?: string }>({ query: (body) => ({ url: '/requests', method: 'POST', body }), invalidatesTags: ['Approval'] }),
    actOnApproval: b.mutation<void, { id: number; action: 'approved' | 'rejected'; remarks?: string }>({ query: ({ id, ...body }) => ({ url: `/requests/${id}/act`, method: 'PATCH', body }), invalidatesTags: ['Approval'] }),
    commentOnApproval: b.mutation<void, { id: number; text: string }>({ query: ({ id, text }) => ({ url: `/requests/${id}/comment`, method: 'POST', body: { text } }), invalidatesTags: ['Approval'] }),
    cancelApproval: b.mutation<void, { id: number; remarks?: string }>({ query: ({ id, remarks }) => ({ url: `/requests/${id}/cancel`, method: 'POST', body: { remarks } }), invalidatesTags: ['Approval'] }),
    remindApproval: b.mutation<void, number>({ query: (id) => ({ url: `/requests/${id}/remind`, method: 'POST' }), invalidatesTags: ['Approval'] }),
    processApprovals: b.mutation<{ data: { reminded: number; escalated: number } }, void>({ query: () => ({ url: '/process', method: 'POST' }), invalidatesTags: ['Approval'] }),

    getApprovalMeta: b.query<{ data: ApprovalMeta }, void>({ query: () => '/meta' }),
    getWorkflows: b.query<{ data: Workflow[] }, void>({ query: () => '/workflows', providesTags: ['Workflow'] }),
    saveWorkflow: b.mutation<void, { id?: number; data: WorkflowPayload }>({
      query: ({ id, data }) => ({ url: id ? `/workflows/${id}` : '/workflows', method: id ? 'PUT' : 'POST', body: data }), invalidatesTags: ['Workflow'],
    }),
    toggleWorkflow: b.mutation<void, number>({ query: (id) => ({ url: `/workflows/${id}/toggle`, method: 'PATCH' }), invalidatesTags: ['Workflow'] }),
    deleteWorkflow: b.mutation<void, number>({ query: (id) => ({ url: `/workflows/${id}`, method: 'DELETE' }), invalidatesTags: ['Workflow'] }),

    getDelegations: b.query<{ data: Delegation[] }, void>({ query: () => '/delegations', providesTags: ['Delegation'] }),
    createDelegation: b.mutation<void, { delegate_user_id: number; from_date: string; to_date: string; reason?: string; user_id?: number }>({
      query: (body) => ({ url: '/delegations', method: 'POST', body }), invalidatesTags: ['Delegation', 'Approval'],
    }),
    deleteDelegation: b.mutation<void, number>({ query: (id) => ({ url: `/delegations/${id}`, method: 'DELETE' }), invalidatesTags: ['Delegation', 'Approval'] }),
  }),
});

export const {
  useGetApprovalDashboardQuery, useGetApprovalInboxQuery, useGetApprovalRequestQuery, useGetCandidatesQuery, useResolveWorkflowQuery,
  useSubmitApprovalMutation, useActOnApprovalMutation, useCommentOnApprovalMutation, useCancelApprovalMutation, useRemindApprovalMutation, useProcessApprovalsMutation,
  useGetApprovalMetaQuery, useGetWorkflowsQuery, useSaveWorkflowMutation, useToggleWorkflowMutation, useDeleteWorkflowMutation,
  useGetDelegationsQuery, useCreateDelegationMutation, useDeleteDelegationMutation,
} = approvalApi;
