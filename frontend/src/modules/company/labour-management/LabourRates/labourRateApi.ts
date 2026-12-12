import { createApi } from '@reduxjs/toolkit/query/react';
import type { BaseQueryFn } from '@reduxjs/toolkit/query/react';
import type {
  AxiosError,
  AxiosRequestConfig,
} from 'axios';

import apiClient, {
  getErrorMessage,
} from '@/services/apiClient';

export type LabourRateStatus =
  | 'active'
  | 'inactive';

export type LabourRateSource =
  | 'contract'
  | 'market'
  | 'internal'
  | 'other';

export interface LabourTypeSummary {
  id: number;
  code: string;
  name: string;
  unit: string;
}

export interface LabourRate {
  id: number;
  labour_type_id: number;

  labour_type?: LabourTypeSummary;

  rate: number;

  effective_from: string;
  effective_to: string | null;

  source: LabourRateSource | string;

  notes: string | null;

  status: LabourRateStatus;

  created_at: string;
  updated_at: string;
}

export interface CreateLabourRatePayload {
  labour_type_id: number;
  rate: number;
  effective_from: string;
  effective_to?: string;
  source: string;
  notes?: string;
  status?: LabourRateStatus;
}

export type UpdateLabourRatePayload =
  Partial<CreateLabourRatePayload>;

export interface LabourRateFilters {
  labour_type_id?: number;
  status?: LabourRateStatus;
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

type AxiosBaseQueryArgs = {
  url: string;
  method?: AxiosRequestConfig['method'];
  body?: unknown;
  params?: AxiosRequestConfig['params'];
  headers?: AxiosRequestConfig['headers'];
};

const axiosBaseQuery: BaseQueryFn<
  AxiosBaseQueryArgs,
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

export const labourRateApi = createApi({
  reducerPath: 'labourRateApi',

  baseQuery: axiosBaseQuery,

  tagTypes: ['LabourRate'],

  endpoints: (builder) => ({

    getLabourRates: builder.query<
      PaginatedResponse<LabourRate>,
      LabourRateFilters | void
    >({
      query: (filters) => ({
        url: '/labour/labour-rates',
        params: filters ?? {},
      }),

      transformResponse: (
        response:
          | PaginatedResponse<LabourRate>
          | LaravelPaginator<LabourRate>
      ) => normalizePaginator(response),

      providesTags: (result) =>
        result
          ? [
              ...result.data.map((rate) => ({
                type: 'LabourRate' as const,
                id: rate.id,
              })),

              {
                type: 'LabourRate' as const,
                id: 'LIST',
              },
            ]
          : [
              {
                type: 'LabourRate' as const,
                id: 'LIST',
              },
            ],
    }),

    getLabourRate: builder.query<
      LabourRate,
      number
    >({
      query: (id) => ({
        url: `/labour/labour-rates/${id}`,
      }),

      providesTags: (_result, _error, id) => [
        {
          type: 'LabourRate',
          id,
        },
      ],
    }),

    createLabourRate: builder.mutation<
      LabourRate,
      CreateLabourRatePayload
    >({
      query: (body) => ({
        url: '/labour/labour-rates',
        method: 'POST',
        body,
      }),

      invalidatesTags: [
        {
          type: 'LabourRate',
          id: 'LIST',
        },
      ],
    }),

    updateLabourRate: builder.mutation<
      LabourRate,
      {
        id: number;
        payload: UpdateLabourRatePayload;
      }
    >({
      query: ({ id, payload }) => ({
        url: `/labour/labour-rates/${id}`,
        method: 'PATCH',
        body: payload,
      }),

      invalidatesTags: (_result, _error, { id }) => [
        {
          type: 'LabourRate',
          id,
        },

        {
          type: 'LabourRate',
          id: 'LIST',
        },
      ],
    }),

    deleteLabourRate: builder.mutation<
      { message: string },
      number
    >({
      query: (id) => ({
        url: `/labour/labour-rates/${id}`,
        method: 'DELETE',
      }),

      invalidatesTags: (_result, _error, id) => [
        {
          type: 'LabourRate',
          id,
        },

        {
          type: 'LabourRate',
          id: 'LIST',
        },
      ],
    }),
  }),
});

export const {
  useGetLabourRatesQuery,
  useGetLabourRateQuery,
  useCreateLabourRateMutation,
  useUpdateLabourRateMutation,
  useDeleteLabourRateMutation,
} = labourRateApi;