import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

// ----------------------------------------------------------------
// Matches:
// SELECT id, name, created_at, updated_at, deleted_at
// FROM vendor_categories
// ----------------------------------------------------------------

export interface VendorCategory {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CreateVendorCategoryPayload {
  name: string;
}

export type UpdateVendorCategoryPayload =
  Partial<CreateVendorCategoryPayload>;

export interface VendorCategoryFilters {
  search?: string;
  page?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export const vendorCategoryApi = createApi({
  reducerPath: 'vendorCategoryApi',

  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/vendors/vendor-categories`,

    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');

      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }

      headers.set('Accept', 'application/json');

      return headers;
    },
  }),

  tagTypes: ['VendorCategory'],

  endpoints: (builder) => ({
    // GET /vendor-categories
    getVendorCategories: builder.query<
      PaginatedResponse<VendorCategory>,
      VendorCategoryFilters | void
    >({
      query: (filters) => ({
        url: '/',
        params: filters ?? {},
      }),

      providesTags: (result) =>
        result
          ? [
              ...result.data.map((category) => ({
                type: 'VendorCategory' as const,
                id: category.id,
              })),
              {
                type: 'VendorCategory' as const,
                id: 'LIST',
              },
            ]
          : [
              {
                type: 'VendorCategory' as const,
                id: 'LIST',
              },
            ],
    }),

    // GET /vendor-categories/{id}
    getVendorCategory: builder.query<VendorCategory, number>({
      query: (id) => `/${id}`,

      providesTags: (_result, _error, id) => [
        {
          type: 'VendorCategory',
          id,
        },
      ],
    }),

    // POST /vendor-categories
    createVendorCategory: builder.mutation<
      VendorCategory,
      CreateVendorCategoryPayload
    >({
      query: (body) => ({
        url: '/',
        method: 'POST',
        body,
      }),

      invalidatesTags: [
        {
          type: 'VendorCategory',
          id: 'LIST',
        },
      ],
    }),

    // PATCH /vendor-categories/{id}
    updateVendorCategory: builder.mutation<
      VendorCategory,
      {
        id: number;
        payload: UpdateVendorCategoryPayload;
      }
    >({
      query: ({ id, payload }) => ({
        url: `/${id}`,
        method: 'PATCH',
        body: payload,
      }),

      invalidatesTags: (_result, _error, { id }) => [
        {
          type: 'VendorCategory',
          id,
        },
        {
          type: 'VendorCategory',
          id: 'LIST',
        },
      ],
    }),

    // DELETE /vendor-categories/{id}
    deleteVendorCategory: builder.mutation<void, number>({
      query: (id) => ({
        url: `/${id}`,
        method: 'DELETE',
      }),

      invalidatesTags: (_result, _error, id) => [
        {
          type: 'VendorCategory',
          id,
        },
        {
          type: 'VendorCategory',
          id: 'LIST',
        },
      ],
    }),

    // PATCH /vendor-categories/{id}/restore
    restoreVendorCategory: builder.mutation<VendorCategory, number>({
      query: (id) => ({
        url: `/${id}/restore`,
        method: 'PATCH',
      }),

      invalidatesTags: (_result, _error, id) => [
        {
          type: 'VendorCategory',
          id,
        },
        {
          type: 'VendorCategory',
          id: 'LIST',
        },
      ],
    }),
  }),
});

export const {
  useGetVendorCategoriesQuery,
  useGetVendorCategoryQuery,
  useCreateVendorCategoryMutation,
  useUpdateVendorCategoryMutation,
  useDeleteVendorCategoryMutation,
  useRestoreVendorCategoryMutation,
} = vendorCategoryApi;