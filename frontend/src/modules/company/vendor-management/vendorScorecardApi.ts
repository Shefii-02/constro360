import { API_BASE_URL } from '../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

// ----------------------------------------------------------------
// Matches: SELECT id, vendor_id, period, delivery_score, quality_score,
// overall_rating, created_at, updated_at, deleted_at FROM vendor_scorecards
// ----------------------------------------------------------------
export interface VendorScorecard {
  id: number;
  vendor_id: number;
  period: string; // e.g. "2026-Q2" or "2026-06" depending on your convention
  delivery_score: number;
  quality_score: number;
  overall_rating: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CreateVendorScorecardPayload {
  vendor_id: number;
  period: string;
  delivery_score: number;
  quality_score: number;
  overall_rating: number;
}

export type UpdateVendorScorecardPayload = Partial<Omit<CreateVendorScorecardPayload, 'vendor_id'>>;

export interface VendorScorecardFilters {
  vendor_id?: number;
  page?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}

export const vendorScorecardApi = createApi({
  reducerPath: 'vendorScorecardApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/vendors/vendor-scorecards`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['VendorScorecard'],
  endpoints: (builder) => ({
    // GET /vendor-scorecards?vendor_id=&page=
    getVendorScorecards: builder.query<PaginatedResponse<VendorScorecard>, VendorScorecardFilters | void>({
      query: (filters) => ({ url: '/', params: filters ?? {} }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map((s) => ({ type: 'VendorScorecard' as const, id: s.id })),
              { type: 'VendorScorecard', id: 'LIST' },
            ]
          : [{ type: 'VendorScorecard', id: 'LIST' }],
    }),

    createVendorScorecard: builder.mutation<VendorScorecard, CreateVendorScorecardPayload>({
      query: (body) => ({ url: '/', method: 'POST', body }),
      invalidatesTags: [{ type: 'VendorScorecard', id: 'LIST' }],
    }),

    updateVendorScorecard: builder.mutation<
      VendorScorecard,
      { id: number; payload: UpdateVendorScorecardPayload }
    >({
      query: ({ id, payload }) => ({ url: `/${id}`, method: 'PATCH', body: payload }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'VendorScorecard', id },
        { type: 'VendorScorecard', id: 'LIST' },
      ],
    }),

    // soft delete
    deleteVendorScorecard: builder.mutation<void, number>({
      query: (id) => ({ url: `/${id}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'VendorScorecard', id },
        { type: 'VendorScorecard', id: 'LIST' },
      ],
    }),

    restoreVendorScorecard: builder.mutation<VendorScorecard, number>({
      query: (id) => ({ url: `/${id}/restore`, method: 'PATCH' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'VendorScorecard', id },
        { type: 'VendorScorecard', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useGetVendorScorecardsQuery,
  useCreateVendorScorecardMutation,
  useUpdateVendorScorecardMutation,
  useDeleteVendorScorecardMutation,
  useRestoreVendorScorecardMutation,
} = vendorScorecardApi;
