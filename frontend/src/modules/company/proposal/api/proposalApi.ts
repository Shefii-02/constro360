import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type {
  Proposal,
  CreateProposalPayload,
  RecordApprovalPayload,
  ProposalApproval,
  ProposalStatus,
  PaginatedResponse,
} from '../types/proposal.types';

export const proposalApi = createApi({
  reducerPath: 'proposalApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/proposals`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['Proposal'],
  endpoints: (builder) => ({
    getProposals: builder.query<PaginatedResponse<Proposal>, { lead_id?: number; status?: ProposalStatus } | void>({
      query: (filters) => ({ url: '/', params: filters ?? {} }),
      providesTags: [{ type: 'Proposal', id: 'LIST' }],
    }),

    getProposal: builder.query<Proposal, number>({
      query: (id) => `/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Proposal', id }],
    }),

    createProposal: builder.mutation<Proposal, CreateProposalPayload>({
      query: (body) => ({ url: '/', method: 'POST', body }),
      invalidatesTags: [{ type: 'Proposal', id: 'LIST' }],
    }),

    createProposalRevision: builder.mutation<Proposal, { proposalId: number; payload: CreateProposalPayload }>({
      query: ({ proposalId, payload }) => ({ url: `/${proposalId}/revisions`, method: 'POST', body: payload }),
      invalidatesTags: [{ type: 'Proposal', id: 'LIST' }],
    }),

    sendProposal: builder.mutation<Proposal, number>({
      query: (id) => ({ url: `/${id}/send`, method: 'PATCH' }),
      invalidatesTags: (_r, _e, id) => [{ type: 'Proposal', id }, { type: 'Proposal', id: 'LIST' }],
    }),

    recordApproval: builder.mutation<ProposalApproval, { proposalId: number; payload: RecordApprovalPayload }>({
      query: ({ proposalId, payload }) => ({ url: `/${proposalId}/approvals`, method: 'POST', body: payload }),
      invalidatesTags: (_r, _e, { proposalId }) => [{ type: 'Proposal', id: proposalId }],
    }),
  }),
});

export const {
  useGetProposalsQuery,
  useGetProposalQuery,
  useCreateProposalMutation,
  useCreateProposalRevisionMutation,
  useSendProposalMutation,
  useRecordApprovalMutation,
} = proposalApi;
