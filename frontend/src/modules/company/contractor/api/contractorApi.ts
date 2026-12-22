import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { LedgerResponse, WorkOrderRow, RunningBillRow, Contractor, CreateContractorPayload, WorkOrder, CreateWorkOrderPayload, RunningBill, PaginatedResponse } from '../types/contractor.types';

const clean = (p: object | void) => Object.fromEntries(Object.entries(p ?? {}).filter(([, v]) => v !== undefined && v !== ''));

export const contractorApi = createApi({
  reducerPath: 'contractorApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/contractors`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['Contractor', 'WorkOrder', 'RunningBill'],
  endpoints: (builder) => ({
    getContractors: builder.query<PaginatedResponse<Contractor>, { trade_type?: string; status?: string; search?: string } | void>({
      query: (filters) => ({ url: '/', params: filters ?? {} }),
      providesTags: [{ type: 'Contractor', id: 'LIST' }],
    }),

    getContractor: builder.query<Contractor, number>({
      query: (id) => `/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Contractor', id }],
    }),

    createContractor: builder.mutation<Contractor, CreateContractorPayload>({
      query: (body) => ({ url: '/', method: 'POST', body }),
      invalidatesTags: [{ type: 'Contractor', id: 'LIST' }],
    }),

    createWorkOrder: builder.mutation<WorkOrder, CreateWorkOrderPayload>({
      query: (body) => ({ url: '/work-orders', method: 'POST', body }),
      invalidatesTags: [{ type: 'WorkOrder', id: 'LIST' }],
    }),

    submitRunningBill: builder.mutation<RunningBill, { work_order_id: number; period?: string; amount_claimed: number }>({
      query: (body) => ({ url: '/running-bills', method: 'POST', body }),
      invalidatesTags: [{ type: 'RunningBill', id: 'LIST' }],
    }),

    approveRunningBill: builder.mutation<RunningBill, { id: number; amount_approved?: number }>({
      query: ({ id, amount_approved }) => ({ url: `/running-bills/${id}/approve`, method: 'PATCH', body: { amount_approved } }),
      invalidatesTags: [{ type: 'RunningBill', id: 'LIST' }, 'WorkOrder'],
    }),

    rejectRunningBill: builder.mutation<void, number>({
      query: (id) => ({ url: `/running-bills/${id}/reject`, method: 'PATCH' }),
      invalidatesTags: [{ type: 'RunningBill', id: 'LIST' }],
    }),

    markBillPaid: builder.mutation<void, number>({
      query: (id) => ({ url: `/running-bills/${id}/mark-paid`, method: 'PATCH' }),
      invalidatesTags: [{ type: 'RunningBill', id: 'LIST' }, 'WorkOrder'],
    }),

    completeWorkOrder: builder.mutation<void, number>({
      query: (id) => ({ url: `/work-orders/${id}/complete`, method: 'PATCH' }),
      invalidatesTags: ['WorkOrder'],
    }),

    getWorkOrders: builder.query<PaginatedResponse<WorkOrderRow>, { project_id?: number; contractor_id?: number; status?: string } | void>({
      query: (p) => ({ url: '/work-orders', params: clean(p) }),
      providesTags: ['WorkOrder'],
    }),

    getRunningBills: builder.query<PaginatedResponse<RunningBillRow>, { work_order_id?: number; status?: string } | void>({
      query: (p) => ({ url: '/running-bills', params: clean(p) }),
      providesTags: [{ type: 'RunningBill', id: 'LIST' }],
    }),

    getContractorLedger: builder.query<LedgerResponse, void>({
      query: () => '/ledger',
      providesTags: [{ type: 'RunningBill', id: 'LIST' }, 'WorkOrder'],
    }),
  }),
});

export const {
  useGetContractorsQuery,
  useGetContractorQuery,
  useCreateContractorMutation,
  useCreateWorkOrderMutation,
  useSubmitRunningBillMutation,
  useApproveRunningBillMutation,
  useRejectRunningBillMutation,
  useMarkBillPaidMutation,
  useCompleteWorkOrderMutation,
  useGetWorkOrdersQuery,
  useGetRunningBillsQuery,
  useGetContractorLedgerQuery,
} = contractorApi;
