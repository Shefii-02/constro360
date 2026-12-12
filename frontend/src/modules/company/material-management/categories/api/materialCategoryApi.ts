import { createApi } from '@reduxjs/toolkit/query/react';
import type { BaseQueryFn } from '@reduxjs/toolkit/query/react';
import type { AxiosError } from 'axios';
import apiClient, { getErrorMessage } from '@/services/apiClient';

export interface MaterialCategory {
  id: number;
  code:string;
  name: string;
  description: string | null;
  is_subcontracted: boolean;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CreateMaterialCategoryPayload {
  name: string;
  description?: string;
  is_subcontracted?: boolean;
  is_active?: boolean;
  sort_order?: number;
}

export type UpdateMaterialCategoryPayload = Partial<CreateMaterialCategoryPayload>;

export interface MaterialCategoryFilters {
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
 * Mirrors leadApi's axiosBaseQuery — kept local rather than shared to avoid
 * a cross-module import cycle; consider hoisting to services/ if a third
 * module needs the same base query.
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

export const materialCategoryApi = createApi({
  reducerPath: 'materialCategoryApi',
  baseQuery: axiosBaseQuery,
  tagTypes: ['MaterialCategory'],
  endpoints: (builder) => ({
    // GET /inventory/material-categories?search=&page=
    getMaterialCategories: builder.query<PaginatedResponse<MaterialCategory>, MaterialCategoryFilters | void>({
      query: (filters) => ({ url: '/inventory/material-categories', params: filters ?? {} }),
      transformResponse: (response: PaginatedResponse<MaterialCategory> | LaravelPaginator<MaterialCategory>) =>
        normalizePaginator(response),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map((c) => ({ type: 'MaterialCategory' as const, id: c.id })),
              { type: 'MaterialCategory', id: 'LIST' },
            ]
          : [{ type: 'MaterialCategory', id: 'LIST' }],
    }),

    // GET /inventory/material-categories/{id}
    getMaterialCategory: builder.query<MaterialCategory, number>({
      query: (id) => ({ url: `/inventory/material-categories/${id}` }),
      providesTags: (_r, _e, id) => [{ type: 'MaterialCategory', id }],
    }),

    // POST /inventory/material-categories
    createMaterialCategory: builder.mutation<MaterialCategory, CreateMaterialCategoryPayload>({
      query: (body) => ({ url: '/inventory/material-categories', method: 'POST', body }),
      invalidatesTags: [{ type: 'MaterialCategory', id: 'LIST' }],
    }),

    // PATCH /inventory/material-categories/{id}
    updateMaterialCategory: builder.mutation<MaterialCategory, { id: number; payload: UpdateMaterialCategoryPayload }>({
      query: ({ id, payload }) => ({
        url: `/inventory/material-categories/${id}`,
        method: 'PATCH',
        body: payload,
      }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'MaterialCategory', id },
        { type: 'MaterialCategory', id: 'LIST' },
      ],
    }),

    // DELETE /inventory/material-categories/{id} — soft delete
    deleteMaterialCategory: builder.mutation<void, number>({
      query: (id) => ({ url: `/inventory/material-categories/${id}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'MaterialCategory', id },
        { type: 'MaterialCategory', id: 'LIST' },
      ],
    }),

    // PATCH /inventory/material-categories/{id}/restore
    restoreMaterialCategory: builder.mutation<MaterialCategory, number>({
      query: (id) => ({ url: `/inventory/material-categories/${id}/restore`, method: 'PATCH' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'MaterialCategory', id },
        { type: 'MaterialCategory', id: 'LIST' },
      ],
    }),

    // PATCH /inventory/material-categories/reorder  body: { items: [{ id, sort_order }] }
    reorderMaterialCategories: builder.mutation<void, { id: number; sort_order: number }[]>({
      query: (items) => ({
        url: '/inventory/material-categories/reorder',
        method: 'PATCH',
        body: { items },
      }),
      invalidatesTags: [{ type: 'MaterialCategory', id: 'LIST' }],
    }),
  }),
});

export const {
  useGetMaterialCategoriesQuery,
  useGetMaterialCategoryQuery,
  useCreateMaterialCategoryMutation,
  useUpdateMaterialCategoryMutation,
  useDeleteMaterialCategoryMutation,
  useRestoreMaterialCategoryMutation,
  useReorderMaterialCategoriesMutation,
} = materialCategoryApi;