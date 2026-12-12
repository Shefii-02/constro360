import { createApi } from '@reduxjs/toolkit/query/react';
import type { BaseQueryFn } from '@reduxjs/toolkit/query/react';
import type { AxiosError } from 'axios';
import apiClient, { getErrorMessage } from '@/services/apiClient';
import type { SkillCategory } from '../SkillCategories/skillCategoryApi';

export type LabourerStatus = 'active' | 'inactive';

export interface Labourer {
  id: number;
  name: string;
  phone: string;
  skill_category_id: number;
  id_proof_no: string | null;
  join_date: string;
  status: LabourerStatus;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;

  primary_skill?: SkillCategory;
  skills?: SkillCategory[];
}

export interface CreateLabourerPayload {
  name: string;
  phone: string;
  skill_category_id: number;
  id_proof_no?: string;
  join_date: string;
  status?: LabourerStatus;

  /**
   * All secondary/sub skills.
   *
   * Primary skill should NOT be included here.
   */
  sub_skill_ids?: number[];
}

export type UpdateLabourerPayload =
  Partial<CreateLabourerPayload>;

export interface LabourerFilters {
  search?: string;
  skill_category_id?: number;
  status?: LabourerStatus;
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

export const labourerApi = createApi({
  reducerPath: 'labourerApi',

  baseQuery: axiosBaseQuery,

  tagTypes: ['Labourer'],

  endpoints: (builder) => ({

    // ---------------------------------------------------------
    // GET /labour/labourers
    // ---------------------------------------------------------
    getLabourers: builder.query<
      PaginatedResponse<Labourer>,
      LabourerFilters | void
    >({
      query: (filters) => ({
        url: '/labour/labourers',
        params: filters ?? {},
      }),

      transformResponse: (
        response:
          | PaginatedResponse<Labourer>
          | LaravelPaginator<Labourer>
      ) => normalizePaginator(response),

      providesTags: (result) =>
        result
          ? [
              ...result.data.map((labourer) => ({
                type: 'Labourer' as const,
                id: labourer.id,
              })),
              {
                type: 'Labourer' as const,
                id: 'LIST',
              },
            ]
          : [
              {
                type: 'Labourer' as const,
                id: 'LIST',
              },
            ],
    }),

    // ---------------------------------------------------------
    // GET /labour/labourers/{id}
    // ---------------------------------------------------------
    // getLabourer: builder.query<Labourer, number>({
    //   query: (id) => ({
    //     url: `/labour/labourers/${id}`,
    //   }),

    //   providesTags: (_result, _error, id) => [
    //     {
    //       type: 'Labourer',
    //       id,
    //     },
    //   ],
    // }),

      getLabourer: builder.query<Labourer, number>({
          query: (id) => ({
            url: `/labour/labourers/${id}`,
          }),
    
          transformResponse: (response: { data: Labourer }) => response.data,
    
          providesTags: (_result, _error, id) => [
            { type: 'Labourer', id },
          ],
        }),

    // ---------------------------------------------------------
    // POST /labour/labourers
    // ---------------------------------------------------------
    createLabourer: builder.mutation<
      Labourer,
      CreateLabourerPayload
    >({
      query: (body) => ({
        url: '/labour/labourers',
        method: 'POST',
        body,
      }),

      invalidatesTags: [
        {
          type: 'Labourer',
          id: 'LIST',
        },
      ],
    }),

    // ---------------------------------------------------------
    // PATCH /labour/labourers/{id}
    // ---------------------------------------------------------
    updateLabourer: builder.mutation<
      Labourer,
      {
        id: number;
        payload: UpdateLabourerPayload;
      }
    >({
      query: ({ id, payload }) => ({
        url: `/labour/labourers/${id}`,
        method: 'PATCH',
        body: payload,
      }),

      invalidatesTags: (_result, _error, { id }) => [
        {
          type: 'Labourer',
          id,
        },
        {
          type: 'Labourer',
          id: 'LIST',
        },
      ],
    }),

    // ---------------------------------------------------------
    // DELETE /labour/labourers/{id}
    // ---------------------------------------------------------
    deleteLabourer: builder.mutation<void, number>({
      query: (id) => ({
        url: `/labour/labourers/${id}`,
        method: 'DELETE',
      }),

      invalidatesTags: (_result, _error, id) => [
        {
          type: 'Labourer',
          id,
        },
        {
          type: 'Labourer',
          id: 'LIST',
        },
      ],
    }),

    // ---------------------------------------------------------
    // PATCH /labour/labourers/{id}/restore
    // ---------------------------------------------------------
    restoreLabourer: builder.mutation<
      Labourer,
      number
    >({
      query: (id) => ({
        url: `/labour/labourers/${id}/restore`,
        method: 'PATCH',
      }),

      invalidatesTags: (_result, _error, id) => [
        {
          type: 'Labourer',
          id,
        },
        {
          type: 'Labourer',
          id: 'LIST',
        },
      ],
    }),
  }),
});

export const {
  
  useGetLabourersQuery,
  useGetLabourerQuery,
  useCreateLabourerMutation,
  useUpdateLabourerMutation,
  useDeleteLabourerMutation,
  useRestoreLabourerMutation,
} = labourerApi;