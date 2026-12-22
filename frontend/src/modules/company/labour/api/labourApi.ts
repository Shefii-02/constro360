import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type {
  Labourer,
  CreateLabourerPayload,
  LabourerStatus,
  MarkAttendancePayload,
  Wage,
  CreateWagePayload,
  PaginatedResponse,
} from '../types/labour.types';

export const labourApi = createApi({
  reducerPath: 'labourApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/labour`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['Labourer', 'Wage'],
  endpoints: (builder) => ({
    getLabourers: builder.query<PaginatedResponse<Labourer>, { skill_category_id?: number; status?: LabourerStatus; search?: string; project_id?: number; per_page?: number } | void>({
      query: (filters) => ({ url: '/labourers', params: filters ?? {} }),
      providesTags: [{ type: 'Labourer', id: 'LIST' }],
    }),

    createLabourer: builder.mutation<Labourer, CreateLabourerPayload>({
      query: (body) => ({ url: '/labourers', method: 'POST', body }),
      invalidatesTags: [{ type: 'Labourer', id: 'LIST' }],
    }),

    markAttendance: builder.mutation<{ marked_count: number }, MarkAttendancePayload>({
      query: (body) => ({ url: '/attendance', method: 'POST', body }),
    }),

    recordDailyOutput: builder.mutation<void, { labourer_id: number; project_id: number; date: string; output_qty: number; unit?: string; task_id?: number }>({
      query: (body) => ({ url: '/daily-output', method: 'POST', body }),
    }),

    createWage: builder.mutation<Wage, CreateWagePayload>({
      query: (body) => ({ url: '/wages', method: 'POST', body }),
      invalidatesTags: [{ type: 'Wage', id: 'LIST' }],
    }),

    markWagePaid: builder.mutation<Wage, number>({
      query: (id) => ({ url: `/wages/${id}/mark-paid`, method: 'PATCH' }),
      invalidatesTags: [{ type: 'Wage', id: 'LIST' }],
    }),
  }),
});

export const {
  useGetLabourersQuery,
  useCreateLabourerMutation,
  useMarkAttendanceMutation,
  useRecordDailyOutputMutation,
  useCreateWageMutation,
  useMarkWagePaidMutation,
} = labourApi;
