import { createApi } from '@reduxjs/toolkit/query/react';
import type { BaseQueryFn } from '@reduxjs/toolkit/query/react';
import type { AxiosError } from 'axios';
import apiClient, { getErrorMessage } from '@/services/apiClient';
import { MaterialCategory } from '../../categories';

// ----------------------------------------------------------------
// Matches: SELECT id, code, name, category_id, unit, reorder_level,
// created_at, updated_at, deleted_at FROM material_master
// ----------------------------------------------------------------
export interface Material {
  id: number;
  code: string;
  name: string;
  category_id: number;
  category_name: string;
  unit: string;
  reorder_level: number;
  category: MaterialCategory;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CreateMaterialPayload {
  code?: string;
  name: string;
  category_id: number;
  unit: string;
  reorder_level?: number;
}

export type UpdateMaterialPayload = Partial<CreateMaterialPayload>;

export interface MaterialFilters {
  category_id?: number;
  search?: string;
  page?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}

interface LaravelPaginator<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

function normalizePaginator<T>(
  response: PaginatedResponse<T> | LaravelPaginator<T>
): PaginatedResponse<T> {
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
 * Bridges RTK Query to the shared axios instance instead of fetchBaseQuery,
 * so every request here goes through apiClient's interceptors — Bearer
 * token attach, DEV logging, and 401 -> clearAllTokens()+redirect all keep
 * working exactly as they do for non-RTKQ calls elsewhere in the app.
 * Mirrors leadApi's/materialCategoryApi's axiosBaseQuery — kept local
 * rather than shared to avoid a cross-module import cycle.
 */
const axiosBaseQuery
  : BaseQueryFn<
    { url: string; method?: string; body?: any; params?: any; headers?: any },
    unknown,
    { status?: number; data: string }
  > = async ({ url, method = 'GET', body, params, headers }) => {
  try {
    const result = await apiClient.request({
      url,
      method,
      data: body,
      params,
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

export const materialMasterApi = createApi({
  reducerPath: 'materialMasterApi',
  baseQuery: axiosBaseQuery,
  tagTypes: ['Material'],
  endpoints: (builder) => ({
    // GET /inventory/materials?category_id=&search=&page=
    getMaterials: builder.query<PaginatedResponse<Material>, MaterialFilters | void>({
      query: (filters) => ({ url: '/inventory/materials', params: filters ?? {} }),
      transformResponse: (response: PaginatedResponse<Material> | LaravelPaginator<Material>) =>
        normalizePaginator(response),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map((m) => ({ type: 'Material' as const, id: m.id })),
              { type: 'Material', id: 'LIST' },
            ]
          : [{ type: 'Material', id: 'LIST' }],
    }),

    // GET /inventory/materials/{id}
    // getMaterial: builder.query<Material, number>({
    //   query: (id) => ({ url: `/inventory/materials/${id}` }),
    //   providesTags: (_r, _e, id) => [{ type: 'Material', id }],
    // }),

     getMaterial: builder.query<Material, number>({
      query: (id) => ({
        url: `/inventory/materials/${id}`,
      }),

      transformResponse: (response: { data: Material }) => response.data,

      providesTags: (_result, _error, id) => [
        { type: 'Material', id },
      ],
    }),

    // POST /inventory/materials
    createMaterial: builder.mutation<Material, CreateMaterialPayload>({
      query: (body) => ({ url: '/inventory/materials', method: 'POST', body }),
      invalidatesTags: [{ type: 'Material', id: 'LIST' }],
    }),

    // PATCH /inventory/materials/{id}
    updateMaterial: builder.mutation<Material, { id: number; payload: UpdateMaterialPayload }>({
      query: ({ id, payload }) => ({
        url: `/inventory/materials/${id}`,
        method: 'PATCH',
        body: payload,
      }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'Material', id },
        { type: 'Material', id: 'LIST' },
      ],
    }),

    // DELETE /inventory/materials/{id} — soft delete
    deleteMaterial: builder.mutation<void, number>({
      query: (id) => ({ url: `/inventory/materials/${id}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'Material', id },
        { type: 'Material', id: 'LIST' },
      ],
    }),

    // PATCH /inventory/materials/{id}/restore
    restoreMaterial: builder.mutation<Material, number>({
      query: (id) => ({ url: `/inventory/materials/${id}/restore`, method: 'PATCH' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'Material', id },
        { type: 'Material', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useGetMaterialsQuery,
  useGetMaterialQuery,
  useCreateMaterialMutation,
  useUpdateMaterialMutation,
  useDeleteMaterialMutation,
  useRestoreMaterialMutation,
} = materialMasterApi;