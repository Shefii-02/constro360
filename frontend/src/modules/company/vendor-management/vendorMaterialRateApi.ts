import { API_BASE_URL } from '../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

// ----------------------------------------------------------------
// Matches: SELECT id, vendor_id, material_id, rate, effective_from,
// effective_to, source, notes, status, created_at, updated_at
// FROM vendor_material_rates
// NOTE: no `deleted_at` — deleting a rate row here is permanent.
//
// PRICE VERSIONING / SUPERSEDE RULE (server-enforced, described here
// so the frontend payloads line up with it):
//   For a given (vendor_id, material_id) pair, only ONE row may have
//   status = 'active' at a time. When a new rate is created for a
//   pair that already has an active row:
//     1. The existing active row's `effective_to` is auto-set to the
//        day before the new row's `effective_from`.
//     2. The existing active row's `status` is flipped to 'superseded'.
//     3. The new row is inserted with status = 'active' and
//        `effective_to` left NULL (open-ended, until superseded again).
//   Because of this, the CREATE payload intentionally does NOT accept
//   `effective_to` or `status` — the server derives both. The client
//   only ever supplies vendor_id, material_id, rate, effective_from,
//   source and notes.
// ----------------------------------------------------------------
export type VendorMaterialRateStatus = 'active' | 'superseded' | 'inactive';
export type VendorMaterialRateSource = 'quotation' | 'contract' | 'market' | 'other';

export interface VendorMaterialRate {
  id: number;
  vendor_id: number;
  material_id: number;
  rate: number;
  effective_from: string;
  effective_to: string | null;
  source: VendorMaterialRateSource | string;
  notes: string | null;
  status: VendorMaterialRateStatus;
  created_at: string;
  updated_at: string;
}

/** A single row for the "add rate(s)" flow — no effective_to/status, server derives both. */
export interface NewVendorMaterialRateItem {
  material_id: number;
  rate: number;
  effective_from: string;
  source: string;
  notes?: string;
}

export interface CreateVendorMaterialRatePayload extends NewVendorMaterialRateItem {
  vendor_id: number;
}

/** Bulk create — add/replace rates for several materials for one vendor in a single request. */
export interface BulkCreateVendorMaterialRatesPayload {
  vendor_id: number;
  items: NewVendorMaterialRateItem[];
}

/**
 * Edits to an existing row. Deliberately excludes `status` — status is
 * only ever changed by the supersede flow, never edited directly.
 * Changing `rate` here does NOT trigger supersede; use the create flow
 * (a new rate row) for an actual price change so the history stays
 * intact. This is for correcting typos in source/notes/effective_from.
 */
export type UpdateVendorMaterialRatePayload = Partial<{
  rate: number;
  effective_from: string;
  source: string;
  notes: string;
}>;

export interface VendorMaterialRateFilters {
  vendor_id?: number;
  material_id?: number;
  status?: VendorMaterialRateStatus;
  page?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}

export const vendorMaterialRateApi = createApi({
  reducerPath: 'vendorMaterialRateApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/vendors/vendor-material-rates`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['VendorMaterialRate'],
  endpoints: (builder) => ({
    // GET /vendor-material-rates?vendor_id=&material_id=&status=&page=
    getVendorMaterialRates: builder.query<
      PaginatedResponse<VendorMaterialRate>,
      VendorMaterialRateFilters | void
    >({
      query: (filters) => ({ url: '/', params: filters ?? {} }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map((r) => ({ type: 'VendorMaterialRate' as const, id: r.id })),
              { type: 'VendorMaterialRate', id: 'LIST' },
            ]
          : [{ type: 'VendorMaterialRate', id: 'LIST' }],
    }),

    // POST /vendor-material-rates — single new rate; supersedes the prior active row, if any
    createVendorMaterialRate: builder.mutation<VendorMaterialRate, CreateVendorMaterialRatePayload>({
      query: (body) => ({ url: '/', method: 'POST', body }),
      invalidatesTags: [{ type: 'VendorMaterialRate', id: 'LIST' }],
    }),

    // POST /vendor-material-rates/bulk — add/replace rates for multiple materials at once
    createVendorMaterialRatesBulk: builder.mutation<
      VendorMaterialRate[],
      BulkCreateVendorMaterialRatesPayload
    >({
      query: (body) => ({ url: '/bulk', method: 'POST', body }),
      invalidatesTags: [{ type: 'VendorMaterialRate', id: 'LIST' }],
    }),

    // PATCH /vendor-material-rates/{id} — corrections only, does not affect supersede state
    updateVendorMaterialRate: builder.mutation<
      VendorMaterialRate,
      { id: number; payload: UpdateVendorMaterialRatePayload }
    >({
      query: ({ id, payload }) => ({ url: `/${id}`, method: 'PATCH', body: payload }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'VendorMaterialRate', id },
        { type: 'VendorMaterialRate', id: 'LIST' },
      ],
    }),

    // hard delete — no deleted_at column on this table
    deleteVendorMaterialRate: builder.mutation<void, number>({
      query: (id) => ({ url: `/${id}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'VendorMaterialRate', id },
        { type: 'VendorMaterialRate', id: 'LIST' },
      ],
    }),

    // Bulk delete — used by the "select rows -> delete" multi-select flow
    deleteVendorMaterialRatesBulk: builder.mutation<void, number[]>({
      query: (ids) => ({ url: '/bulk-delete', method: 'POST', body: { ids } }),
      invalidatesTags: [{ type: 'VendorMaterialRate', id: 'LIST' }],
    }),
  }),
});

export const {
  useGetVendorMaterialRatesQuery,
  useCreateVendorMaterialRateMutation,
  useCreateVendorMaterialRatesBulkMutation,
  useUpdateVendorMaterialRateMutation,
  useDeleteVendorMaterialRateMutation,
  useDeleteVendorMaterialRatesBulkMutation,
} = vendorMaterialRateApi;
