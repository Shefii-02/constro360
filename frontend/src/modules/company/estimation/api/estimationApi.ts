import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from '@reduxjs/toolkit/query/react';
import type {
  Boq,
  BoqItem,
  Material,
  LabourType,
  Equipment,
  Vendor,
  VendorMaterialRate,
  VendorRateComparison,
  Estimate,
  Proposal,
  DuplicateMaterialMatch,
  CostAnalytics,
} from '../types/estimation.types';

export interface EstimationDashboardSummary {
  total_boqs: number;
  approved_boqs: number;
  total_estimates: number;
  approved_estimates: number;
  total_boq_value: number;
  total_estimate_value: number;
  approved_estimate_value: number;
}

export interface EstimationDashboardResponse {
  summary: EstimationDashboardSummary;
  recent_boqs: Boq[];
}

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  prepareHeaders: (headers) => {
    headers.set('Accept', 'application/json');
    const token = localStorage.getItem('auth_token');
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return headers;
  },
});

/** Resolve estimation and shared company endpoints against the configured API host. */
const baseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = (args, api, extra) => {
  const req: FetchArgs = typeof args === 'string' ? { url: args } : { ...args };
  if (!req.url.startsWith('http')) {
    if (req.url.startsWith('/api/company/')) {
      req.url = `${API_BASE_URL}${req.url.slice('/api/company'.length)}`;
    } else if (req.url.startsWith('/api/')) {
      req.url = `${new URL(API_BASE_URL).origin}${req.url}`;
    } else {
      req.url = `${API_BASE_URL}/estimation${req.url.startsWith('/') ? '' : '/'}${req.url}`;
    }
  }
  return rawBaseQuery(req, api, extra);
};

const unwrap = <T,>(r: { data: T } | T): T => (r && typeof r === 'object' && 'data' in (r as object) && !Array.isArray(r) ? (r as { data: T }).data : (r as T));

export const estimationApi = createApi({
  reducerPath: 'estimationApi',
  baseQuery,
  tagTypes: [
    'Boq',
    'BoqItem',
    'Estimate',
    'Material',
    'Labour',
    'Equipment',
    'Vendor',
    'VendorRate',
    'Proposal',
  ],
  endpoints: (builder) => ({
    listBoqs: builder.query<
      { data: Boq[] },
      {
        opportunity_id?: number;
        page?: number;
        per_page?: number;
        search?: string;
        status?: Boq['status'];
      }
    >({
      query: (params) => ({ url: '/boqs', params }),
      providesTags: ['Boq'],
    }),

    getEstimationDashboard: builder.query<EstimationDashboardResponse, void>({
      query: () => '/dashboard/estimation',
      providesTags: ['Boq', 'Estimate'],
    }),

    getBoq: builder.query<Boq, number>({
      query: (id) => `/boqs/${id}`,
      transformResponse: (r: { data: Boq }) => unwrap(r),
      providesTags: (_r, _e, id) => [{ type: 'Boq', id }],
    }),

    createBoq: builder.mutation<Boq, Partial<Boq>>({
      query: (body) => ({ url: '/boqs', method: 'POST', body }),
      transformResponse: (r: { data: Boq }) => unwrap(r),
      invalidatesTags: ['Boq'],
    }),

    updateBoq: builder.mutation<Boq, { id: number; data: Partial<Boq> }>({
      query: ({ id, data }) => ({
        url: `/boqs/${id}`,
        method: 'PUT',
        body: data,
      }),
      transformResponse: (r: { data: Boq }) => unwrap(r),
      invalidatesTags: (_r, _e, { id }) => ['Boq', { type: 'Boq', id }],
    }),

    approveBoq: builder.mutation<Boq, number>({
      query: (id) => ({ url: `/boqs/${id}/approve`, method: 'PATCH' }),
      transformResponse: (r: { data: Boq }) => unwrap(r),
      invalidatesTags: ['Boq'],
    }),

    submitBoqForApproval: builder.mutation<{ approval_request_id: number }, number>({
      query: (id) => ({ url: `/boqs/${id}/submit-approval`, method: 'POST', body: {} }),
      transformResponse: (r: { data: { approval_request_id: number } }) => unwrap(r),
      invalidatesTags: ['Boq'],
    }),

    createBoqRevision: builder.mutation<Boq, number>({
      query: (id) => ({ url: `/boqs/${id}/revisions`, method: 'POST', body: {} }),
      transformResponse: (r: { data: Boq }) => unwrap(r),
      invalidatesTags: ['Boq'],
    }),

    deleteBoq: builder.mutation<void, number>({
      query: (id) => ({ url: `/boqs/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Boq'],
    }),

    listBoqItems: builder.query<{ data: BoqItem[] }, number>({
      query: (boqId) => `/boqs/${boqId}/items`,
      providesTags: ['BoqItem'],
    }),

    createBoqItem: builder.mutation<BoqItem, { boqId: number; data: Partial<BoqItem> }>({
      query: ({ boqId, data }) => ({
        url: `/boqs/${boqId}/items`,
        method: 'POST',
        body: data,
      }),
      transformResponse: (r: { data: BoqItem }) => unwrap(r),
      invalidatesTags: ['Boq', 'BoqItem'],
    }),

    bulkCreateBoqItems: builder.mutation<
      { data: BoqItem[] },
      { boqId: number; items: Partial<BoqItem>[] }
    >({
      query: ({ boqId, items }) => ({
        url: `/boqs/${boqId}/items/bulk`,
        method: 'POST',
        body: { items },
      }),
      invalidatesTags: ['Boq', 'BoqItem'],
    }),

    updateBoqItem: builder.mutation<BoqItem, { id: number; data: Partial<BoqItem> }>({
      query: ({ id, data }) => ({
        url: `/boq-items/${id}`,
        method: 'PUT',
        body: data,
      }),
      transformResponse: (r: { data: BoqItem }) => unwrap(r),
      invalidatesTags: ['Boq', 'BoqItem'],
    }),

    deleteBoqItem: builder.mutation<void, { boqId: number; itemId: number }>({
      query: ({ boqId, itemId }) => ({
        url: `/boqs/${boqId}/items/${itemId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Boq', 'BoqItem'],
    }),

    checkDuplicateMaterials: builder.mutation<
      { duplicates: DuplicateMaterialMatch[] },
      { boqId: number; material_id: number; exclude_item_id?: number }
    >({
      query: ({ boqId, material_id, exclude_item_id }) => ({
        url: `/boqs/${boqId}/items/check-duplicates`,
        method: 'POST',
        body: { material_id, exclude_item_id },
      }),
    }),

    listMaterials: builder.query<{ data: Material[] }, void>({
      query: () => '/api/company/inventory/materials',
      providesTags: ['Material'],
    }),

    listLabourTypes: builder.query<{ data: LabourType[] }, void>({
      query: () => '/labour-types',
      providesTags: ['Labour'],
    }),

    listEquipment: builder.query<{ data: Equipment[] }, void>({
      query: () => '/api/company/equipment',
      providesTags: ['Equipment'],
    }),

    listVendors: builder.query<{ data: Vendor[] }, void>({
      query: () => '/vendors',
      providesTags: ['Vendor'],
    }),

    getVendorMaterialRates: builder.query<
      { data: VendorMaterialRate[] },
      { vendorId: number; materialId?: number }
    >({
      query: ({ vendorId, materialId }) => ({
        url: `/vendors/${vendorId}/material-rates`,
        params: materialId ? { material_id: materialId } : undefined,
      }),
      providesTags: ['VendorRate'],
    }),

    compareVendorRates: builder.query<
      { data: VendorRateComparison[] },
      { boqId: number }
    >({
      query: ({ boqId }) => `/boqs/${boqId}/vendor-rate-comparison`,
      providesTags: ['VendorRate'],
    }),

    listEstimates: builder.query<{ data: Estimate[] }, { opportunity_id?: number; boq_id?: number }>({
      query: (params) => ({ url: '/estimates', params }),
      providesTags: ['Estimate'],
    }),

    getEstimate: builder.query<Estimate, number>({
      query: (id) => `/estimates/${id}`,
      transformResponse: (r: { data: Estimate }) => unwrap(r),
      providesTags: (_r, _e, id) => [{ type: 'Estimate', id }],
    }),

    createEstimate: builder.mutation<Estimate, Partial<Estimate>>({
      query: (body) => ({ url: '/estimates', method: 'POST', body }),
      transformResponse: (r: { data: Estimate }) => unwrap(r),
      invalidatesTags: ['Estimate'],
    }),

    updateEstimate: builder.mutation<Estimate, { id: number; data: Partial<Estimate> }>({
      query: ({ id, data }) => ({
        url: `/estimates/${id}`,
        method: 'PUT',
        body: data,
      }),
      transformResponse: (r: { data: Estimate }) => unwrap(r),
      invalidatesTags: ['Estimate'],
    }),

    deleteEstimate: builder.mutation<void, number>({
      query: (id) => ({ url: `/estimates/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Estimate'],
    }),

    approveEstimate: builder.mutation<Estimate, number>({
      query: (id) => ({ url: `/estimates/${id}/approve`, method: 'POST' }),
      transformResponse: (r: { data: Estimate }) => unwrap(r),
      invalidatesTags: ['Estimate'],
    }),

    getEstimateAnalytics: builder.query<CostAnalytics, number>({
      query: (estimateId) => `/estimates/${estimateId}/analytics`,
      providesTags: (_r, _e, id) => [{ type: 'Estimate', id }],
    }),

    createProposalFromEstimate: builder.mutation<
      Proposal,
      { estimateId: number; data: { title?: string; scope_of_work?: string; payment_terms?: string; terms_conditions?: string } }
    >({
      query: ({ estimateId, data }) => ({
        url: `/estimates/${estimateId}/proposal`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Proposal', 'Estimate'],
    }),

    sendProposal: builder.mutation<
      Proposal,
      { proposalId: number; data: { email?: string; message?: string } }
    >({
      query: ({ proposalId, data }) => ({
        url: `/proposals/${proposalId}/send`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Proposal'],
    }),
  }),
});

export const {
  useListBoqsQuery,
  useGetBoqQuery,
  useCreateBoqMutation,
  useUpdateBoqMutation,
  useDeleteBoqMutation,
  useApproveBoqMutation,
  useSubmitBoqForApprovalMutation,
  useCreateBoqRevisionMutation,
  useListBoqItemsQuery,
  useCreateBoqItemMutation,
  useBulkCreateBoqItemsMutation,
  useUpdateBoqItemMutation,
  useDeleteBoqItemMutation,
  useCheckDuplicateMaterialsMutation,
  useListMaterialsQuery,
  useListLabourTypesQuery,
  useListEquipmentQuery,
  useListVendorsQuery,
  useGetVendorMaterialRatesQuery,
  useCompareVendorRatesQuery,
  useListEstimatesQuery,
  useGetEstimateQuery,
  useCreateEstimateMutation,
  useUpdateEstimateMutation,
  useDeleteEstimateMutation,
  useApproveEstimateMutation,
  useGetEstimateAnalyticsQuery,
  useCreateProposalFromEstimateMutation,
  useSendProposalMutation,
  useGetEstimationDashboardQuery,
} = estimationApi;
