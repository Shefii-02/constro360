import { createApi } from '@reduxjs/toolkit/query/react';
import type { BaseQueryFn } from '@reduxjs/toolkit/query/react';
import type { AxiosError, AxiosRequestConfig } from 'axios';
import apiClient, { getErrorMessage } from '@/services/apiClient';

import type {
  AssignedUser,
  StaffOption,
  BoqSummary,
  Campaign,
  CreateCampaignPayload,
  CreateLeadActivityPayload,
  CreateLeadPayload,
  CreateLeadSourcePayload,
  CreateOpportunityPayload,
  EstimateSummary,
  Lead,
  LeadActivity,
  LeadFilters,
  LeadSource,
  LookupDetails,
  LookupFilters,
  Opportunity,
  PaginatedResponse,
  UpdateCampaignPayload,
  UpdateLeadActivityPayload,
  UpdateLeadPayload,
  UpdateLeadSourcePayload,
  UpdateLeadStatusPayload,
  UpdateOpportunityPayload,
} from '../types/lead.types';

interface ImportLeadsResponse {
  imported: number;
  failed: number;
  skipped: number;
  leads: Lead[];
  errors: { row: number; reason: string; data?: Record<string, string> }[];
  skipped_rows: { row: number; phone: string; existing_lead_code: string }[];
  unassigned_warnings: { row: number; name: string }[];
  created_sources: string[];
  created_campaigns: string[];
}

interface LaravelPaginator<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

function normalizePaginator<T>(response: PaginatedResponse<T> | LaravelPaginator<T>): PaginatedResponse<T> {
  if ('meta' in response) return response;
  return {
    data: response.data,
    meta: {
      current_page: response.current_page,
      last_page: response.last_page,
      per_page: response.per_page,
      total: response.total,
    },
  };
}

/**
 * Lead activities are plain JSON almost always — only build a multipart
 * FormData body when the payload actually carries a File to upload (the
 * `attachment` field). Mirrors the FormData/headers pattern importLeads
 * already uses below for the same reason: don't force a JSON content-type
 * onto a multipart request, or axios's own boundary header gets clobbered.
 */
function buildActivityRequest(
  url: string,
  method: 'POST' | 'PUT',
  data: CreateLeadActivityPayload | UpdateLeadActivityPayload
) {
  if (!data.attachment) {
    // Strip the (always-null-here) attachment key rather than send it as JSON null.
    const { attachment: _unused, ...rest } = data;
    return { url, method, body: rest };
  }

  const formData = new FormData();
  Object.entries(data).forEach(([key, value]) => {
    if (value === null || value === undefined) return;
    formData.append(key, value as string | Blob);
  });
  // PUT + multipart is unreliable in some setups — Laravel's own convention
  // is POST with a _method override field for multipart updates.
  if (method === 'PUT') formData.append('_method', 'PUT');

  return {
    url,
    method: method === 'PUT' ? 'POST' : method,
    body: formData,
    headers: { 'Content-Type': 'multipart/form-data' },
  };
}

/**
 * Bridges RTK Query to the shared axios instance instead of fetchBaseQuery,
 * so every request here goes through apiClient's interceptors — Bearer
 * token attach, DEV logging, and 401 -> clearAllTokens()+redirect all keep
 * working exactly as they do for non-RTKQ calls elsewhere in the app.
 *
 * `responseType` is passed through per-endpoint so exportLeads can request
 * a blob instead of JSON — axios needs that set on the request itself.
 */
const axiosBaseQuery = (): BaseQueryFn<
  {
    url: string;
    method?: AxiosRequestConfig['method'];
    body?: AxiosRequestConfig['data'];
    params?: AxiosRequestConfig['params'];
    responseType?: AxiosRequestConfig['responseType'];
    headers?: AxiosRequestConfig['headers'];
  },
  unknown,
  { status?: number; data: string }
> =>
  async ({ url, method = 'GET', body, params, responseType, headers }) => {
    try {
      const result = await apiClient.request({
        url,
        method,
        data: body,
        params,
        responseType,
        headers,
      });
      return { data: result.data };
    } catch (err) {
      const axiosError = err as AxiosError;
      return {
        error: {
          status: axiosError.response?.status,
          data: getErrorMessage(axiosError),
        },
      };
    }
  };
export const leadApi = createApi({
  reducerPath: 'leadApi',
  baseQuery: axiosBaseQuery(),
  tagTypes: ['Lead', 'LeadSource', 'Campaign', 'LeadActivity', 'Opportunity', 'Boq', 'Estimate'],
  endpoints: (builder) => ({
    getLeads: builder.query<PaginatedResponse<Lead>, LeadFilters | void>({
      query: (filters) => ({ url: '/crm/leads', params: filters ?? {} }),
      transformResponse: (response: PaginatedResponse<Lead> | LaravelPaginator<Lead>) => normalizePaginator(response),
      providesTags: (result) =>
        result
          ? [...result.data.map((l) => ({ type: 'Lead' as const, id: l.id })), { type: 'Lead', id: 'LIST' }]
          : [{ type: 'Lead', id: 'LIST' }],
    }),

    getLead: builder.query<Lead, number>({
      query: (id) => ({ url: `/crm/leads/${id}` }),
      transformResponse: (response: { data: Lead }) => response.data,

      providesTags: (_r, _e, id) => [
        { type: 'Lead', id },
      ],


    }),

    createLead: builder.mutation<Lead, CreateLeadPayload>({
      query: (body) => ({ url: '/crm/leads', method: 'POST', body }),
      invalidatesTags: [{ type: 'Lead', id: 'LIST' }],
    }),

    updateLead: builder.mutation<Lead, { id: number; data: UpdateLeadPayload }>({
      query: ({ id, data }) => ({ url: `/crm/leads/${id}`, method: 'PUT', body: data }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Lead', id }, { type: 'Lead', id: 'LIST' }],
    }),

    // assigned_to: number | null — null must be sent explicitly to clear an
    // assignment. Omitting the key entirely (undefined) would let a PATCH
    // endpoint read it as "leave unchanged" instead of "unassign".
    assignLead: builder.mutation<Lead, { id: number; assigned_to: number | null; assigned_employee_id?: number | null }>({
      query: ({ id, assigned_to, assigned_employee_id }) => ({
        url: `/crm/leads/${id}/assign`,
        method: 'PATCH',
        body: assigned_employee_id ? { assigned_employee_id } : { assigned_to },
      }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Lead', id }, { type: 'Lead', id: 'LIST' }],
    }),

    updateLeadStatus: builder.mutation<Lead, { id: number; payload: UpdateLeadStatusPayload }>({
      query: ({ id, payload }) => ({ url: `/crm/leads/${id}/status`, method: 'PATCH', body: payload }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Lead', id }, { type: 'Lead', id: 'LIST' }],
    }),

    deleteLead: builder.mutation<void, number>({
      query: (id) => ({ url: `/crm/leads/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'Lead', id: 'LIST' }],
    }),

    getLeadActivities: builder.query<LeadActivity[], number>({
      query: (leadId) => ({ url: `/crm/leads/${leadId}/activities` }),
      providesTags: (result, _e, leadId) =>
        result
          ? [
              ...result.map((a) => ({ type: 'LeadActivity' as const, id: a.id })),
              { type: 'LeadActivity' as const, id: `LIST-${leadId}` },
            ]
          : [{ type: 'LeadActivity' as const, id: `LIST-${leadId}` }],
    }),

    createLeadActivity: builder.mutation<LeadActivity, { leadId: number; data: CreateLeadActivityPayload }>({
      query: ({ leadId, data }) => buildActivityRequest(`/crm/leads/${leadId}/activities`, 'POST', data),
      // Also bumps the Lead tag so activities_count (if the API returns one) refreshes on the list/detail views.
      invalidatesTags: (_r, _e, { leadId }) => [
        { type: 'LeadActivity', id: `LIST-${leadId}` },
        { type: 'Lead', id: leadId },
      ],
    }),

    updateLeadActivity: builder.mutation<
      LeadActivity,
      { leadId: number; activityId: number; data: UpdateLeadActivityPayload }
    >({
      query: ({ leadId, activityId, data }) =>
        buildActivityRequest(`/crm/leads/${leadId}/activities/${activityId}`, 'PUT', data),
      invalidatesTags: (_r, _e, { leadId, activityId }) => [
        { type: 'LeadActivity', id: activityId },
        { type: 'LeadActivity', id: `LIST-${leadId}` },
      ],
    }),

    deleteLeadActivity: builder.mutation<void, { leadId: number; activityId: number }>({
      query: ({ leadId, activityId }) => ({ url: `/crm/leads/${leadId}/activities/${activityId}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, { leadId, activityId }) => [
        { type: 'LeadActivity', id: activityId },
        { type: 'LeadActivity', id: `LIST-${leadId}` },
      ],
    }),

    getLeadSources: builder.query<LeadSource[], void>({
      query: () => ({ url: '/crm/lead-sources' }),
      providesTags: ['LeadSource'],
    }),

    listLeadSources: builder.query<PaginatedResponse<LeadSource>, LookupFilters | void>({
      query: (params) => ({ url: '/crm/lead-sources', params: params ?? { page: 1 } }),
      transformResponse: (response: PaginatedResponse<LeadSource> | LaravelPaginator<LeadSource>) =>
        normalizePaginator(response),
      providesTags: [{ type: 'LeadSource', id: 'LIST' }],
    }),

    getLeadSourceDetails: builder.query<LookupDetails<LeadSource>, { id: number; filters?: LookupFilters }>({
      query: ({ id, filters }) => ({ url: `/crm/lead-sources/${id}`, params: filters ?? {} }),
      transformResponse: (response: { source: LeadSource; leads: PaginatedResponse<Lead> | LaravelPaginator<Lead> }) => ({
        item: response.source,
        leads: normalizePaginator(response.leads),
      }),
      providesTags: (_r, _e, { id }) => [{ type: 'LeadSource', id }],
    }),

    createLeadSource: builder.mutation<LeadSource, CreateLeadSourcePayload>({
      query: (body) => ({ url: '/crm/lead-sources', method: 'POST', body }),
      invalidatesTags: [{ type: 'LeadSource', id: 'LIST' }, 'LeadSource'],
    }),

    updateLeadSource: builder.mutation<LeadSource, { id: number; data: UpdateLeadSourcePayload }>({
      query: ({ id, data }) => ({ url: `/crm/lead-sources/${id}`, method: 'PUT', body: data }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'LeadSource', id }, { type: 'LeadSource', id: 'LIST' }, 'LeadSource'],
    }),

    deleteLeadSource: builder.mutation<void, number>({
      query: (id) => ({ url: `/crm/lead-sources/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'LeadSource', id: 'LIST' }, 'LeadSource'],
    }),

    getCampaigns: builder.query<Campaign[], void>({
      query: () => ({ url: '/crm/campaigns' }),
      providesTags: ['Campaign'],
    }),

    listCampaigns: builder.query<PaginatedResponse<Campaign>, LookupFilters | void>({
      query: (params) => ({ url: '/crm/campaigns', params: params ?? { page: 1 } }),
      transformResponse: (response: PaginatedResponse<Campaign> | LaravelPaginator<Campaign>) => normalizePaginator(response),
      providesTags: [{ type: 'Campaign', id: 'LIST' }],
    }),

    getCampaignDetails: builder.query<LookupDetails<Campaign>, { id: number; filters?: LookupFilters }>({
      query: ({ id, filters }) => ({ url: `/crm/campaigns/${id}`, params: filters ?? {} }),
      transformResponse: (response: { campaign: Campaign; leads: PaginatedResponse<Lead> | LaravelPaginator<Lead> }) => ({
        item: response.campaign,
        leads: normalizePaginator(response.leads),
      }),
      providesTags: (_r, _e, { id }) => [{ type: 'Campaign', id }],
    }),

    createCampaign: builder.mutation<Campaign, CreateCampaignPayload>({
      query: (body) => ({ url: '/crm/campaigns', method: 'POST', body }),
      invalidatesTags: [{ type: 'Campaign', id: 'LIST' }, 'Campaign'],
    }),

    updateCampaign: builder.mutation<Campaign, { id: number; data: UpdateCampaignPayload }>({
      query: ({ id, data }) => ({ url: `/crm/campaigns/${id}`, method: 'PUT', body: data }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Campaign', id }, { type: 'Campaign', id: 'LIST' }, 'Campaign'],
    }),

    deleteCampaign: builder.mutation<void, number>({
      query: (id) => ({ url: `/crm/campaigns/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'Campaign', id: 'LIST' }, 'Campaign'],
    }),

    getOpportunitiesForLead: builder.query<Opportunity[], number>({
      query: (leadId) => ({ url: '/crm/opportunities', params: { lead_id: leadId, per_page: 50 } }),
      transformResponse: (response: PaginatedResponse<Opportunity> | LaravelPaginator<Opportunity> | Opportunity[]) =>
        Array.isArray(response) ? response : normalizePaginator(response).data,
      providesTags: (_r, _e, leadId) => [{ type: 'Opportunity', id: `LEAD-${leadId}` }],
    }),

    createOpportunity: builder.mutation<Opportunity, CreateOpportunityPayload>({
      query: (body) => ({ url: '/crm/opportunities', method: 'POST', body }),
      invalidatesTags: (_r, _e, body) => (body.lead_id ? [{ type: 'Opportunity', id: `LEAD-${body.lead_id}` }] : []),
    }),

    updateOpportunity: builder.mutation<Opportunity, { id: number; data: UpdateOpportunityPayload; leadId?: number }>({
      query: ({ id, data }) => ({ url: `/crm/opportunities/${id}`, method: 'PUT', body: data }),
      invalidatesTags: (_r, _e, { leadId }) => (leadId ? [{ type: 'Opportunity', id: `LEAD-${leadId}` }] : []),
    }),

    deleteOpportunity: builder.mutation<void, { id: number; leadId?: number }>({
      query: ({ id }) => ({ url: `/crm/opportunities/${id}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, { leadId }) => (leadId ? [{ type: 'Opportunity', id: `LEAD-${leadId}` }] : []),
    }),

    // The backend route is not always present yet, so fall back to an empty list
    // instead of breaking the CRM lead detail page when the endpoint is unavailable.
    getBoqsForLead: builder.query<BoqSummary[], number>({
      async queryFn(leadId, _queryApi, _extraOptions, fetchWithBQ) {
        const result = await fetchWithBQ({ url: `/crm/leads/${leadId}/boqs` });

        if (result.error) {
          if ('status' in result.error && result.error.status === 404) {
            return { data: [] };
          }

          return { error: result.error };
        }

        const payload = result.data as BoqSummary[] | { data?: BoqSummary[]; boqs?: BoqSummary[] } | undefined;
        const items = Array.isArray(payload)
          ? payload
          : payload?.data ?? payload?.boqs ?? [];

        return { data: items };
      },
      providesTags: (_r, _e, leadId) => [{ type: 'Boq', id: `LEAD-${leadId}` }],
    }),

    getEstimatesForBoq: builder.query<EstimateSummary[], number>({
      query: (boqId) => ({ url: `/crm/boqs/${boqId}/estimates` }),
      providesTags: (_r, _e, boqId) => [{ type: 'Estimate', id: `BOQ-${boqId}` }],
    }),

    createEstimateVersion: builder.mutation<EstimateSummary, number>({
      query: (estimateId) => ({ url: `/crm/estimates/${estimateId}/revise`, method: 'POST' }),
      invalidatesTags: (result) => (result ? [{ type: 'Estimate', id: `BOQ-${result.boq_id}` }] : []),
    }),

    getStaff: builder.query<AssignedUser[], void>({
      query: () => ({ url: '/crm/staff', params: { users_only: 1 } }),
    }),

    // Users plus HR employees without a login (id is null for those; use `key`).
    getAssignableStaff: builder.query<StaffOption[], void>({
      query: () => ({ url: '/crm/staff' }),
    }),

    // responseType: 'blob' — axios needs this on the request config itself
    // to return binary data instead of trying to JSON-parse a CSV body.
    exportLeads: builder.query<Blob, LeadFilters | void>({
      query: (filters) => ({
        url: '/crm/leads/export',
        params: filters ?? {},
        responseType: 'blob',
      }),
    }),

    // FormData as the body — apiClient's default 'Content-Type: application/json'
    // header must NOT be forced here, or the multipart boundary axios sets
    // automatically for FormData gets overridden and the upload breaks.
    // Passing headers: {} at the request level lets axios set its own.
    importLeads: builder.mutation<ImportLeadsResponse, FormData>({
      query: (formData) => ({
        url: '/crm/leads/import',
        method: 'POST',
        body: formData,
        headers: { 'Content-Type': 'multipart/form-data' },
      }),
      invalidatesTags: [{ type: 'Lead', id: 'LIST' }],
    }),
  }),
});

export const {
  useGetLeadsQuery,
  useGetLeadQuery,
  useCreateLeadMutation,
  useUpdateLeadMutation,
  useAssignLeadMutation,
  useUpdateLeadStatusMutation,
  useDeleteLeadMutation,
  useGetLeadActivitiesQuery,
  useCreateLeadActivityMutation,
  useUpdateLeadActivityMutation,
  useDeleteLeadActivityMutation,
  useGetOpportunitiesForLeadQuery,
  useCreateOpportunityMutation,
  useUpdateOpportunityMutation,
  useDeleteOpportunityMutation,
  useGetBoqsForLeadQuery,
  useGetEstimatesForBoqQuery,
  useCreateEstimateVersionMutation,
  useGetLeadSourcesQuery,
  useListLeadSourcesQuery,
  useGetLeadSourceDetailsQuery,
  useCreateLeadSourceMutation,
  useUpdateLeadSourceMutation,
  useDeleteLeadSourceMutation,
  useGetCampaignsQuery,
  useListCampaignsQuery,
  useGetCampaignDetailsQuery,
  useCreateCampaignMutation,
  useUpdateCampaignMutation,
  useDeleteCampaignMutation,
  useGetStaffQuery,
  useGetAssignableStaffQuery,
  useLazyExportLeadsQuery,
  useImportLeadsMutation,
} = leadApi;