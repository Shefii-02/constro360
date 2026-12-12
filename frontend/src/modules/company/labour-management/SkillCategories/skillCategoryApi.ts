import { createApi } from '@reduxjs/toolkit/query/react';
import type { BaseQueryFn } from '@reduxjs/toolkit/query/react';
import type { AxiosError } from 'axios';
import apiClient, { getErrorMessage } from '@/services/apiClient';

// ============================================================
// Types
// ============================================================

export interface SkillCategory {
  id: number;
  job_type: string;
  name: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CreateSkillCategoryPayload {
  job_type: string;
  name: string;
}

export type UpdateSkillCategoryPayload =
  Partial<CreateSkillCategoryPayload>;

export interface SkillCategoryFilters {
  search?: string;
  job_type?: string;
  page?: number;
  per_page?: number;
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

interface LaravelPaginator<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

// ============================================================
// Normalize Laravel pagination
// ============================================================

function normalizePaginator<T>(
  response: PaginatedResponse<T> | LaravelPaginator<T>
): PaginatedResponse<T> {
  if ('meta' in response) {
    return response;
  }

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

// ============================================================
// Axios Base Query
// ============================================================

const axiosBaseQuery: BaseQueryFn<
  {
    url: string;
    method?: string;
    body?: any;
    params?: any;
    headers?: any;
  },
  unknown,
  {
    status?: number;
    data: string;
  }
> = async ({
  url,
  method = 'GET',
  body,
  params,
  headers,
}) => {
  try {
    const result = await apiClient.request({
      url,
      method,
      data: body,
      params,
      headers,
    });

    return {
      data: result.data,
    };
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

// ============================================================
// API
// ============================================================

export const skillCategoryApi = createApi({
  reducerPath: 'skillCategoryApi',

  baseQuery: axiosBaseQuery,

  tagTypes: ['SkillCategory'],

  endpoints: (builder) => ({

    // ========================================================
    // LIST
    // GET /labour/skill-categories
    // ========================================================

    getSkillCategories: builder.query<
      PaginatedResponse<SkillCategory>,
      SkillCategoryFilters | void
    >({
      query: (filters) => ({
        url: '/labour/skill-categories',
        params: filters ?? {},
      }),

      transformResponse: (
        response:
          | PaginatedResponse<SkillCategory>
          | LaravelPaginator<SkillCategory>
      ) => normalizePaginator(response),

      providesTags: (result) =>
        result
          ? [
              ...result.data.map((item) => ({
                type: 'SkillCategory' as const,
                id: item.id,
              })),
              {
                type: 'SkillCategory' as const,
                id: 'LIST',
              },
            ]
          : [
              {
                type: 'SkillCategory' as const,
                id: 'LIST',
              },
            ],
    }),

    // ========================================================
    // SHOW
    // GET /labour/skill-categories/{id}
    // ========================================================

    getSkillCategory: builder.query<
      SkillCategory,
      number
    >({
      query: (id) => ({
        url: `/labour/skill-categories/${id}`,
      }),

      providesTags: (_result, _error, id) => [
        {
          type: 'SkillCategory',
          id,
        },
      ],
    }),

    // ========================================================
    // CREATE
    // POST /labour/skill-categories
    // ========================================================

    createSkillCategory: builder.mutation<
      SkillCategory,
      CreateSkillCategoryPayload
    >({
      query: (body) => ({
        url: '/labour/skill-categories',
        method: 'POST',
        body,
      }),

      invalidatesTags: [
        {
          type: 'SkillCategory',
          id: 'LIST',
        },
      ],
    }),

    // ========================================================
    // UPDATE
    // PATCH /labour/skill-categories/{id}
    // ========================================================

    updateSkillCategory: builder.mutation<
      SkillCategory,
      {
        id: number;
        payload: UpdateSkillCategoryPayload;
      }
    >({
      query: ({ id, payload }) => ({
        url: `/labour/skill-categories/${id}`,
        method: 'PATCH',
        body: payload,
      }),

      invalidatesTags: (_result, _error, { id }) => [
        {
          type: 'SkillCategory',
          id,
        },
        {
          type: 'SkillCategory',
          id: 'LIST',
        },
      ],
    }),

    // ========================================================
    // DELETE
    // DELETE /labour/skill-categories/{id}
    // ========================================================

    deleteSkillCategory: builder.mutation<
      void,
      number
    >({
      query: (id) => ({
        url: `/labour/skill-categories/${id}`,
        method: 'DELETE',
      }),

      invalidatesTags: (_result, _error, id) => [
        {
          type: 'SkillCategory',
          id,
        },
        {
          type: 'SkillCategory',
          id: 'LIST',
        },
      ],
    }),

    // ========================================================
    // RESTORE
    // PATCH /labour/skill-categories/{id}/restore
    // ========================================================

    restoreSkillCategory: builder.mutation<
      SkillCategory,
      number
    >({
      query: (id) => ({
        url: `/labour/skill-categories/${id}/restore`,
        method: 'PATCH',
      }),

      invalidatesTags: (_result, _error, id) => [
        {
          type: 'SkillCategory',
          id,
        },
        {
          type: 'SkillCategory',
          id: 'LIST',
        },
      ],
    }),
  }),
});

// ============================================================
// Hooks
// ============================================================

export const {
  useGetSkillCategoriesQuery,
  useGetSkillCategoryQuery,
  useCreateSkillCategoryMutation,
  useUpdateSkillCategoryMutation,
  useDeleteSkillCategoryMutation,
  useRestoreSkillCategoryMutation,
} = skillCategoryApi;