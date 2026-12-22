import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { GrnDetail, ProcurementAnalytics, MaterialRequestRow, RequisitionRow, GrnRow, PurchaseOrder, CreatePoPayload, PoStatus, CreateGrnPayload, PaginatedResponse } from '../types/procurement.types';

const clean = (p: object | void) => Object.fromEntries(Object.entries(p ?? {}).filter(([, v]) => v !== undefined && v !== ''));

export const procurementApi = createApi({
  reducerPath: 'procurementApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/procurement`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['PurchaseOrder', 'MaterialRequest', 'Requisition', 'Grn'],
  endpoints: (builder) => ({
    getPurchaseOrders: builder.query<PaginatedResponse<PurchaseOrder>, { vendor_id?: number; status?: PoStatus } | void>({
      query: (filters) => ({ url: '/purchase-orders', params: filters ?? {} }),
      providesTags: [{ type: 'PurchaseOrder', id: 'LIST' }],
    }),

    getPurchaseOrder: builder.query<PurchaseOrder, number>({
      query: (id) => `/purchase-orders/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'PurchaseOrder', id }],
    }),

    createPurchaseOrder: builder.mutation<PurchaseOrder, CreatePoPayload>({
      query: (body) => ({ url: '/purchase-orders', method: 'POST', body }),
      invalidatesTags: [{ type: 'PurchaseOrder', id: 'LIST' }],
    }),

    approvePurchaseOrder: builder.mutation<PurchaseOrder, number>({
      query: (id) => ({ url: `/purchase-orders/${id}/approve`, method: 'PATCH' }),
      invalidatesTags: (_r, _e, id) => [{ type: 'PurchaseOrder', id }, { type: 'PurchaseOrder', id: 'LIST' }],
    }),

    createGrn: builder.mutation<void, CreateGrnPayload>({
      query: (body) => ({ url: '/grns', method: 'POST', body }),
      invalidatesTags: (_r, _e, { po_id }) => [{ type: 'PurchaseOrder', id: po_id }, 'Grn'],
    }),

    createMaterialRequest: builder.mutation<void, { project_id: number; material_id: number; quantity: number; required_by_date?: string }>({
      query: (body) => ({ url: '/material-requests', method: 'POST', body }),
      invalidatesTags: ['MaterialRequest'],
    }),

    createRequisition: builder.mutation<void, { material_request_id: number }>({
      query: (body) => ({ url: '/requisitions', method: 'POST', body }),
      invalidatesTags: ['Requisition', 'MaterialRequest'],
    }),

    submitRequisition: builder.mutation<void, number>({
      query: (id) => ({ url: `/requisitions/${id}/submit`, method: 'PATCH' }),
      invalidatesTags: ['Requisition'],
    }),

    approveRequisition: builder.mutation<void, number>({
      query: (id) => ({ url: `/requisitions/${id}/approve`, method: 'PATCH' }),
      invalidatesTags: ['Requisition'],
    }),

    updateMaterialRequestStatus: builder.mutation<void, { id: number; status: 'approved' | 'rejected' | 'fulfilled' }>({
      query: ({ id, status }) => ({ url: `/material-requests/${id}/status`, method: 'PATCH', body: { status } }),
      invalidatesTags: ['MaterialRequest'],
    }),

    getMaterialRequests: builder.query<PaginatedResponse<MaterialRequestRow>, { project_id?: number; status?: string } | void>({
      query: (p) => ({ url: '/material-requests', params: clean(p) }),
      providesTags: ['MaterialRequest'],
    }),

    getRequisitions: builder.query<PaginatedResponse<RequisitionRow>, { project_id?: number; status?: string } | void>({
      query: (p) => ({ url: '/requisitions', params: clean(p) }),
      providesTags: ['Requisition'],
    }),

    getGrns: builder.query<PaginatedResponse<GrnRow>, { po_id?: number } | void>({
      query: (p) => ({ url: '/grns', params: clean(p) }),
      providesTags: ['Grn'],
    }),

    getGrn: builder.query<GrnDetail, number>({
      query: (id) => `/grns/${id}`,
      transformResponse: (r: { data: GrnDetail }) => r.data,
      providesTags: (_r, _e, id) => [{ type: 'Grn', id }],
    }),

    getProcurementAnalytics: builder.query<{ data: ProcurementAnalytics }, { from?: string; to?: string } | void>({
      query: (p) => ({ url: '/analytics', params: clean(p) }),
      providesTags: ['PurchaseOrder', 'Grn'],
    }),
  }),
});

export const {
  useGetPurchaseOrdersQuery,
  useGetPurchaseOrderQuery,
  useCreatePurchaseOrderMutation,
  useApprovePurchaseOrderMutation,
  useCreateGrnMutation,
  useGetGrnQuery,
  useCreateMaterialRequestMutation,
  useCreateRequisitionMutation,
  useSubmitRequisitionMutation,
  useUpdateMaterialRequestStatusMutation,
  useGetMaterialRequestsQuery,
  useGetRequisitionsQuery,
  useGetGrnsQuery,
  useGetProcurementAnalyticsQuery,
  useApproveRequisitionMutation,
} = procurementApi;
