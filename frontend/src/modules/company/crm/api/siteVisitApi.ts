import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

// ----------------------------------------------------------------
// Matches: SELECT id, lead_id, opportunity_id, visit_code, visit_date,
// visit_time, location, site_address, assigned_to, contact_name,
// contact_phone, visit_type, status, purpose, site_observations,
// requirements, notes, site_area, site_area_unit, next_follow_up_date,
// follow_up_notes, created_by, created_at, updated_at, deleted_at
// FROM site_visits
//
// ASSUMPTION: only a column list was available for this table (no
// ENUM definitions like lead_follow_ups had), so `status`, `visit_type`,
// and `site_area_unit` are typed as plain `string` below rather than a
// union — narrow them to real enum values once confirmed.
// `visit_code` is assumed server-generated (like other document/BOQ
// codes in this app) and `created_by` is set server-side from the
// authenticated user, so neither is in the create payload.
// ----------------------------------------------------------------
export interface SiteVisit {
  id: number;
  lead_id: number;
  opportunity_id: number | null;
  visit_code: string;
  visit_date: string;
  visit_time: string | null;
  location: string | null;
  site_address: string | null;
  assigned_to: number | null;
  contact_name: string | null;
  contact_phone: string | null;
  visit_type: string | null;
  status: string;
  purpose: string | null;
  site_observations: string | null;
  requirements: string | null;
  notes: string | null;
  site_area: number | null;
  site_area_unit: string | null;
  next_follow_up_date: string | null;
  follow_up_notes: string | null;
  created_by: number | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CreateSiteVisitPayload {
  lead_id: number;
  opportunity_id?: number;
  visit_date: string;
  visit_time?: string;
  location?: string;
  site_address?: string;
  assigned_to?: number;
  contact_name?: string;
  contact_phone?: string;
  visit_type?: string;
  status?: string;
  purpose?: string;
  site_observations?: string;
  requirements?: string;
  notes?: string;
  site_area?: number;
  site_area_unit?: string;
  next_follow_up_date?: string;
  follow_up_notes?: string;
}

export type UpdateSiteVisitPayload = Partial<Omit<CreateSiteVisitPayload, 'lead_id'>>;

export interface SiteVisitFilters {
  lead_id?: number;
  opportunity_id?: number;
  status?: string;
  page?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}

export const siteVisitApi = createApi({
  reducerPath: 'siteVisitApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/crm/site-visits`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['SiteVisit'],
  endpoints: (builder) => ({
    // GET /site-visits?lead_id=&opportunity_id=&status=&page=
    getSiteVisits: builder.query<PaginatedResponse<SiteVisit>, SiteVisitFilters | void>({
      query: (filters) => ({ url: '/', params: filters ?? {} }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map((v) => ({ type: 'SiteVisit' as const, id: v.id })),
              { type: 'SiteVisit', id: 'LIST' },
            ]
          : [{ type: 'SiteVisit', id: 'LIST' }],
    }),

    createSiteVisit: builder.mutation<SiteVisit, CreateSiteVisitPayload>({
      query: (body) => ({ url: '/', method: 'POST', body }),
      invalidatesTags: [{ type: 'SiteVisit', id: 'LIST' }],
    }),

    updateSiteVisit: builder.mutation<SiteVisit, { id: number; payload: UpdateSiteVisitPayload }>({
      query: ({ id, payload }) => ({ url: `/${id}`, method: 'PATCH', body: payload }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'SiteVisit', id },
        { type: 'SiteVisit', id: 'LIST' },
      ],
    }),

    // soft delete
    deleteSiteVisit: builder.mutation<void, number>({
      query: (id) => ({ url: `/${id}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'SiteVisit', id },
        { type: 'SiteVisit', id: 'LIST' },
      ],
    }),

    restoreSiteVisit: builder.mutation<SiteVisit, number>({
      query: (id) => ({ url: `/${id}/restore`, method: 'PATCH' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'SiteVisit', id },
        { type: 'SiteVisit', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useGetSiteVisitsQuery,
  useCreateSiteVisitMutation,
  useUpdateSiteVisitMutation,
  useDeleteSiteVisitMutation,
  useRestoreSiteVisitMutation,
} = siteVisitApi;