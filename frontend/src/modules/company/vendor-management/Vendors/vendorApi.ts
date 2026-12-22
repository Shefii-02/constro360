import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

// ----------------------------------------------------------------
// Matches: SELECT id, name, category_id, gstin, status, onboarded_at,
// created_at, updated_at, deleted_at, code, contact_person, email,
// phone, alternate_phone, tax_number, address, notes FROM vendors
// ----------------------------------------------------------------
export type VendorStatus = 'active' | 'inactive' | 'blacklisted';

export interface Vendor {
  id: number;
  code: string;
  name: string;
  category_id: number;
  gstin: string | null;
  tax_number: string | null;
  contact_person: string | null;
  email: string | null;
  phone: string | null;
  alternate_phone: string | null;
  address: string | null;
  notes: string | null;
  status: VendorStatus;
  onboarded_at: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CreateVendorPayload {
  name: string;
  category_id: number;
  gstin?: string;
  tax_number?: string;
  contact_person?: string;
  email?: string;
  phone?: string;
  alternate_phone?: string;
  address?: string;
  notes?: string;
  status?: VendorStatus;
  onboarded_at?: string;
}

export type UpdateVendorPayload = Partial<CreateVendorPayload>;

export interface VendorFilters {
  category_id?: number;
  status?: VendorStatus;
  search?: string;
  page?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}

export const vendorApi = createApi({
  reducerPath: 'vendorApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/vendors`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['Vendor'],
  endpoints: (builder) => ({
    // GET /vendors?category_id=&status=&search=&page=
    getVendors: builder.query<PaginatedResponse<Vendor>, VendorFilters | void>({
      query: (filters) => ({ url: '/', params: filters ?? {} }),
      providesTags: (result) =>
        result
          ? [
            ...result.data.map((v) => ({ type: 'Vendor' as const, id: v.id })),
            { type: 'Vendor', id: 'LIST' },
          ]
          : [{ type: 'Vendor', id: 'LIST' }],
    }),

    // getVendor: builder.query<Vendor, number>({
    //   query: (id) => `/${id}`,
    //   providesTags: (_r, _e, id) => [{ type: 'Vendor', id }],
    // }),


    getVendor: builder.query<Vendor, number>({
      query: (id) => ({
        url: `/${id}`,
      }),

      transformResponse: (response: { data: Vendor }) => response.data,

      providesTags: (_result, _error, id) => [
        { type: 'Vendor', id },
      ],
    }),

    createVendor: builder.mutation<Vendor, CreateVendorPayload>({
      query: (body) => ({ url: '/', method: 'POST', body }),
      invalidatesTags: [{ type: 'Vendor', id: 'LIST' }],
    }),

    updateVendor: builder.mutation<Vendor, { id: number; payload: UpdateVendorPayload }>({
      query: ({ id, payload }) => ({ url: `/${id}`, method: 'PATCH', body: payload }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'Vendor', id },
        { type: 'Vendor', id: 'LIST' },
      ],
    }),

    // soft delete
    deleteVendor: builder.mutation<void, number>({
      query: (id) => ({ url: `/${id}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'Vendor', id },
        { type: 'Vendor', id: 'LIST' },
      ],
    }),

    restoreVendor: builder.mutation<Vendor, number>({
      query: (id) => ({ url: `/${id}/restore`, method: 'PATCH' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'Vendor', id },
        { type: 'Vendor', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useGetVendorsQuery,
  useGetVendorQuery,
  useCreateVendorMutation,
  useUpdateVendorMutation,
  useDeleteVendorMutation,
  useRestoreVendorMutation,
} = vendorApi;
