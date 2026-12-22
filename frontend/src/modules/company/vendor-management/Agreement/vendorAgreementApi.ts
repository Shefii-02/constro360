import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

// ----------------------------------------------------------------
// Matches: SELECT id, vendor_id, contract_id, start_date, end_date,
// created_at, updated_at, deleted_at FROM vendor_agreements
// ----------------------------------------------------------------
export interface VendorAgreement {
  id: number;
  vendor_id: number;
  contract_id: string;
  start_date: string;
  end_date: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CreateVendorAgreementPayload {
  vendor_id: number;
  contract_id: string;
  start_date: string;
  end_date?: string;
}

export type UpdateVendorAgreementPayload = Partial<Omit<CreateVendorAgreementPayload, 'vendor_id'>>;

export interface VendorAgreementFilters {
  vendor_id?: number;
  page?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}

export const vendorAgreementApi = createApi({
  reducerPath: 'vendorAgreementApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/vendors/vendor-agreements`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['VendorAgreement'],
  endpoints: (builder) => ({
    // GET /vendor-agreements?vendor_id=&page=
    getVendorAgreements: builder.query<PaginatedResponse<VendorAgreement>, VendorAgreementFilters | void>({
      query: (filters) => ({ url: '/', params: filters ?? {} }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map((a) => ({ type: 'VendorAgreement' as const, id: a.id })),
              { type: 'VendorAgreement', id: 'LIST' },
            ]
          : [{ type: 'VendorAgreement', id: 'LIST' }],
    }),

    createVendorAgreement: builder.mutation<VendorAgreement, CreateVendorAgreementPayload>({
      query: (body) => ({ url: '/', method: 'POST', body }),
      invalidatesTags: [{ type: 'VendorAgreement', id: 'LIST' }],
    }),

    updateVendorAgreement: builder.mutation<
      VendorAgreement,
      { id: number; payload: UpdateVendorAgreementPayload }
    >({
      query: ({ id, payload }) => ({ url: `/${id}`, method: 'PATCH', body: payload }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'VendorAgreement', id },
        { type: 'VendorAgreement', id: 'LIST' },
      ],
    }),

    // soft delete
    deleteVendorAgreement: builder.mutation<void, number>({
      query: (id) => ({ url: `/${id}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'VendorAgreement', id },
        { type: 'VendorAgreement', id: 'LIST' },
      ],
    }),

    restoreVendorAgreement: builder.mutation<VendorAgreement, number>({
      query: (id) => ({ url: `/${id}/restore`, method: 'PATCH' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'VendorAgreement', id },
        { type: 'VendorAgreement', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useGetVendorAgreementsQuery,
  useCreateVendorAgreementMutation,
  useUpdateVendorAgreementMutation,
  useDeleteVendorAgreementMutation,
  useRestoreVendorAgreementMutation,
} = vendorAgreementApi;
