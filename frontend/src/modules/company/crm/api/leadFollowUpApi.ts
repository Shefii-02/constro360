import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

// ----------------------------------------------------------------
// Matches the `lead_follow_ups` table structure:
// id, lead_id, assigned_to, type, subject, notes, scheduled_at,
// completed_at, status, reminder_enabled, reminder_at, outcome,
// created_at, updated_at, deleted_at
//
// ASSUMPTION: the `type` and `status` enums were truncated in the
// screenshot ('site...' / 'overdue...'). Assumed here as
// `type: 'site_visit'` and `status: 'overdue'` — confirm against the
// real column definition and adjust the unions below if different.
// ----------------------------------------------------------------
export type LeadFollowUpType = 'call' | 'whatsapp' | 'email' | 'meeting' | 'site_visit';
export type LeadFollowUpStatus = 'pending' | 'completed' | 'cancelled' | 'overdue';

export interface LeadFollowUp {
  id: number;
  lead_id: number;
  assigned_to: number | null;
  type: LeadFollowUpType;
  subject: string;
  notes: string | null;
  scheduled_at: string;
  completed_at: string | null;
  status: LeadFollowUpStatus;
  reminder_enabled: boolean;
  reminder_at: string | null;
  outcome: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CreateLeadFollowUpPayload {
  lead_id: number;
  type: LeadFollowUpType;
  subject: string;
  notes?: string;
  scheduled_at: string;
  assigned_to?: number;
  reminder_enabled?: boolean;
  reminder_at?: string;
}

export type UpdateLeadFollowUpPayload = Partial<Omit<CreateLeadFollowUpPayload, 'lead_id'>>;

export interface CompleteLeadFollowUpPayload {
  id: number;
  outcome?: string;
}

export interface LeadFollowUpFilters {
  lead_id?: number;
  status?: LeadFollowUpStatus;
  page?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}

export const leadFollowUpApi = createApi({
  reducerPath: 'leadFollowUpApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/crm/lead-follow-ups`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['LeadFollowUp'],
  endpoints: (builder) => ({
    // GET /lead-follow-ups?lead_id=&status=&page=
    getLeadFollowUps: builder.query<PaginatedResponse<LeadFollowUp>, LeadFollowUpFilters | void>({
      query: (filters) => ({ url: '/', params: filters ?? {} }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map((f) => ({ type: 'LeadFollowUp' as const, id: f.id })),
              { type: 'LeadFollowUp', id: 'LIST' },
            ]
          : [{ type: 'LeadFollowUp', id: 'LIST' }],
    }),

    createLeadFollowUp: builder.mutation<LeadFollowUp, CreateLeadFollowUpPayload>({
      query: (body) => ({ url: '/', method: 'POST', body }),
      invalidatesTags: [{ type: 'LeadFollowUp', id: 'LIST' }],
    }),

    updateLeadFollowUp: builder.mutation<
      LeadFollowUp,
      { id: number; payload: UpdateLeadFollowUpPayload }
    >({
      query: ({ id, payload }) => ({ url: `/${id}`, method: 'PATCH', body: payload }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'LeadFollowUp', id },
        { type: 'LeadFollowUp', id: 'LIST' },
      ],
    }),

    // Convenience endpoint for the common "mark done" action — sets
    // status: 'completed' and completed_at server-side.
    completeLeadFollowUp: builder.mutation<LeadFollowUp, CompleteLeadFollowUpPayload>({
      query: ({ id, outcome }) => ({
        url: `/${id}/complete`,
        method: 'PATCH',
        body: { outcome },
      }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'LeadFollowUp', id },
        { type: 'LeadFollowUp', id: 'LIST' },
      ],
    }),

    // soft delete
    deleteLeadFollowUp: builder.mutation<void, number>({
      query: (id) => ({ url: `/${id}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'LeadFollowUp', id },
        { type: 'LeadFollowUp', id: 'LIST' },
      ],
    }),

    restoreLeadFollowUp: builder.mutation<LeadFollowUp, number>({
      query: (id) => ({ url: `/${id}/restore`, method: 'PATCH' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'LeadFollowUp', id },
        { type: 'LeadFollowUp', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useGetLeadFollowUpsQuery,
  useCreateLeadFollowUpMutation,
  useUpdateLeadFollowUpMutation,
  useCompleteLeadFollowUpMutation,
  useDeleteLeadFollowUpMutation,
  useRestoreLeadFollowUpMutation,
} = leadFollowUpApi;