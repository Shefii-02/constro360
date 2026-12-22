import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { ContractDetail, ContractRow, ContractSummary, DmsDashboard, DmsMeta, DocDetail, DocRow, Folder, Paged, ReviewRow } from '../types/dms.types';

const clean = (p: object | void) => Object.fromEntries(Object.entries(p ?? {}).filter(([, v]) => v !== undefined && v !== '' && v !== null && v !== false));

export const dmsApi = createApi({
  reducerPath: 'dmsApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/dms`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      headers.set('Accept', 'application/json');
      return headers;
    },
  }),
  tagTypes: ['Doc', 'Folder', 'Review', 'Contract', 'Dash'],
  endpoints: (b) => ({
    getDmsMeta: b.query<{ data: DmsMeta }, void>({ query: () => '/meta' }),
    getDmsDashboard: b.query<{ data: DmsDashboard }, { project_id?: number } | void>({ query: (p) => ({ url: '/dashboard', params: clean(p) }), providesTags: ['Dash', 'Doc', 'Review', 'Contract'] }),

    getFolders: b.query<{ data: Folder[]; unfiled: number }, { project_id?: number } | void>({ query: (p) => ({ url: '/folders', params: clean(p) }), providesTags: ['Folder', 'Doc'] }),
    createFolder: b.mutation<void, { name: string; parent_id?: number | null; project_id?: number | null }>({ query: (body) => ({ url: '/folders', method: 'POST', body }), invalidatesTags: ['Folder'] }),
    updateFolder: b.mutation<void, { id: number; name?: string; parent_id?: number | null }>({ query: ({ id, ...body }) => ({ url: `/folders/${id}`, method: 'PUT', body }), invalidatesTags: ['Folder'] }),
    deleteFolder: b.mutation<void, number>({ query: (id) => ({ url: `/folders/${id}`, method: 'DELETE' }), invalidatesTags: ['Folder'] }),

    getDocuments: b.query<Paged<DocRow>, { project_id?: number; folder_id?: number | 'none'; category?: string; status?: string; discipline?: string; search?: string; expiring?: boolean; sort?: string; page?: number; per_page?: number } | void>({
      query: (p) => ({ url: '/documents', params: clean(p) }), providesTags: ['Doc'],
    }),
    getDocument: b.query<{ data: DocDetail }, number>({ query: (id) => `/documents/${id}`, providesTags: ['Doc', 'Review'] }),
    uploadDocuments: b.mutation<{ data: { ids: number[] } }, FormData>({ query: (body) => ({ url: '/documents', method: 'POST', body }), invalidatesTags: ['Doc', 'Folder', 'Dash'] }),
    updateDocument: b.mutation<void, { id: number; data: Record<string, unknown> }>({ query: ({ id, data }) => ({ url: `/documents/${id}`, method: 'PUT', body: data }), invalidatesTags: ['Doc', 'Folder'] }),
    setDocumentStatus: b.mutation<void, { id: number; status: string; remarks?: string }>({ query: ({ id, ...body }) => ({ url: `/documents/${id}/status`, method: 'PATCH', body }), invalidatesTags: ['Doc', 'Dash'] }),
    deleteDocument: b.mutation<void, number>({ query: (id) => ({ url: `/documents/${id}`, method: 'DELETE' }), invalidatesTags: ['Doc', 'Folder', 'Dash'] }),
    bulkDocuments: b.mutation<{ data: { affected: number; skipped: number } }, { ids: number[]; action: 'move' | 'delete' | 'status'; folder_id?: number | null; status?: string }>({
      query: (body) => ({ url: '/documents/bulk', method: 'POST', body }), invalidatesTags: ['Doc', 'Folder', 'Dash'],
    }),
    uploadVersion: b.mutation<void, { id: number; form: FormData }>({ query: ({ id, form }) => ({ url: `/documents/${id}/versions`, method: 'POST', body: form }), invalidatesTags: ['Doc', 'Review', 'Dash'] }),

    requestReview: b.mutation<void, { id: number; approver_ids: number[]; due_date?: string; message?: string }>({ query: ({ id, ...body }) => ({ url: `/documents/${id}/approvals`, method: 'POST', body }), invalidatesTags: ['Doc', 'Review', 'Dash'] }),
    getReviews: b.query<{ data: ReviewRow[] }, 'mine' | 'requested'>({ query: (scope) => ({ url: '/approvals', params: { scope } }), providesTags: ['Review'] }),
    signReview: b.mutation<void, { id: number; signature_type: 'drawn' | 'typed'; signature_data?: string; signed_name: string; remarks?: string; agree: boolean }>({
      query: ({ id, ...body }) => ({ url: `/approvals/${id}/sign`, method: 'PATCH', body }), invalidatesTags: ['Doc', 'Review', 'Dash'],
    }),
    rejectReview: b.mutation<void, { id: number; remarks: string }>({ query: ({ id, ...body }) => ({ url: `/approvals/${id}/reject`, method: 'PATCH', body }), invalidatesTags: ['Doc', 'Review', 'Dash'] }),
    cancelReview: b.mutation<void, number>({ query: (id) => ({ url: `/approvals/${id}`, method: 'DELETE' }), invalidatesTags: ['Doc', 'Review', 'Dash'] }),

    getContracts: b.query<Paged<ContractRow>, { type?: string; status?: string; project_id?: number; search?: string; page?: number } | void>({ query: (p) => ({ url: '/contracts', params: clean(p) }), providesTags: ['Contract'] }),
    getContractSummary: b.query<{ data: ContractSummary }, void>({ query: () => '/contracts/summary', providesTags: ['Contract'] }),
    getContract: b.query<{ data: ContractDetail }, number>({ query: (id) => `/contracts/${id}`, providesTags: ['Contract'] }),
    saveContract: b.mutation<void, { id?: number; form: FormData }>({ query: ({ id, form }) => ({ url: id ? `/contracts/${id}` : '/contracts', method: 'POST', body: form }), invalidatesTags: ['Contract', 'Doc', 'Dash'] }),
    deleteContract: b.mutation<void, number>({ query: (id) => ({ url: `/contracts/${id}`, method: 'DELETE' }), invalidatesTags: ['Contract', 'Dash'] }),
  }),
});

export const {
  useGetDmsMetaQuery, useGetDmsDashboardQuery, useGetFoldersQuery, useCreateFolderMutation, useUpdateFolderMutation, useDeleteFolderMutation,
  useGetDocumentsQuery, useGetDocumentQuery, useUploadDocumentsMutation, useUpdateDocumentMutation, useSetDocumentStatusMutation, useDeleteDocumentMutation, useBulkDocumentsMutation, useUploadVersionMutation,
  useRequestReviewMutation, useGetReviewsQuery, useSignReviewMutation, useRejectReviewMutation, useCancelReviewMutation,
  useGetContractsQuery, useGetContractSummaryQuery, useGetContractQuery, useSaveContractMutation, useDeleteContractMutation,
} = dmsApi;
