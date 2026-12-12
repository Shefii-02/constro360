import { createApi } from '@reduxjs/toolkit/query/react';
import type { BaseQueryFn } from '@reduxjs/toolkit/query/react';
import type { AxiosError } from 'axios';
import apiClient, { getErrorMessage } from '@/services/apiClient';

export type LabourTypeStatus = 'active' | 'inactive';

export interface LabourType {
  id: number;
  code: string;
  name: string;
  category: string | null;
  unit: string;
  description: string | null;
  status: LabourTypeStatus;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CreateLabourTypePayload {
  code: string;
  name: string;
  category?: string;
  unit: string;
  description?: string;
  status?: LabourTypeStatus;
}

export type UpdateLabourTypePayload =
  Partial<CreateLabourTypePayload>;

export interface LabourTypeFilters {
  category?: string;
  status?: LabourTypeStatus;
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

interface LaravelPaginator<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

function normalizePaginator<T>(
  response:
    | PaginatedResponse<T>
    | LaravelPaginator<T>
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

const axiosBaseQuery: BaseQueryFn<
  {
    url: string;
    method?: string;
    body?: unknown;
    params?: unknown;
    headers?: Record<string, string>;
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

export const labourTypeApi = createApi({
  reducerPath: 'labourTypeApi',

  baseQuery: axiosBaseQuery,

  tagTypes: ['LabourType'],

  endpoints: (builder) => ({

    // GET /labour/labour-types
    getLabourTypes: builder.query<
      PaginatedResponse<LabourType>,
      LabourTypeFilters | void
    >({
      query: (filters) => ({
        url: '/labour/labour-types',
        params: filters ?? {},
      }),

      transformResponse: (
        response:
          | PaginatedResponse<LabourType>
          | LaravelPaginator<LabourType>
      ) => normalizePaginator(response),

      providesTags: (result) =>
        result
          ? [
              ...result.data.map((item) => ({
                type: 'LabourType' as const,
                id: item.id,
              })),
              {
                type: 'LabourType' as const,
                id: 'LIST',
              },
            ]
          : [
              {
                type: 'LabourType' as const,
                id: 'LIST',
              },
            ],
    }),

    // GET /labour/labour-types/{id}
    getLabourType: builder.query<LabourType, number>({
      query: (id) => ({
        url: `/labour/labour-types/${id}`,
      }),

      providesTags: (_result, _error, id) => [
        {
          type: 'LabourType',
          id,
        },
      ],
    }),

    // POST
    createLabourType: builder.mutation<
      LabourType,
      CreateLabourTypePayload
    >({
      query: (body) => ({
        url: '/labour/labour-types',
        method: 'POST',
        body,
      }),

      invalidatesTags: [
        {
          type: 'LabourType',
          id: 'LIST',
        },
      ],
    }),

    // PATCH /{id}
    updateLabourType: builder.mutation<
      LabourType,
      {
        id: number;
        payload: UpdateLabourTypePayload;
      }
    >({
      query: ({ id, payload }) => ({
        url: `/labour/labour-types/${id}`,
        method: 'PATCH',
        body: payload,
      }),

      invalidatesTags: (_result, _error, { id }) => [
        {
          type: 'LabourType',
          id,
        },
        {
          type: 'LabourType',
          id: 'LIST',
        },
      ],
    }),

    // DELETE /{id}
    deleteLabourType: builder.mutation<
      void,
      number
    >({
      query: (id) => ({
        url: `/labour/labour-types/${id}`,
        method: 'DELETE',
      }),

      invalidatesTags: (_result, _error, id) => [
        {
          type: 'LabourType',
          id,
        },
        {
          type: 'LabourType',
          id: 'LIST',
        },
      ],
    }),

    // PATCH /{id}/restore
    restoreLabourType: builder.mutation<
      LabourType,
      number
    >({
      query: (id) => ({
        url: `/labour/labour-types/${id}/restore`,
        method: 'PATCH',
      }),

      invalidatesTags: (_result, _error, id) => [
        {
          type: 'LabourType',
          id,
        },
        {
          type: 'LabourType',
          id: 'LIST',
        },
      ],
    }),
  }),
});

export const {
  useGetLabourTypesQuery,
  useGetLabourTypeQuery,
  useCreateLabourTypeMutation,
  useUpdateLabourTypeMutation,
  useDeleteLabourTypeMutation,
  useRestoreLabourTypeMutation,
} = labourTypeApi;