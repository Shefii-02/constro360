import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { FleetItem, FuelLog, JobType, MaintenanceJob, MaintenanceSchedule, Paginated, UsageLog, UtilizationRow } from '../types/equipmentOps.types';

const clean = (p: object | void) => Object.fromEntries(Object.entries(p ?? {}).filter(([, v]) => v !== undefined && v !== ''));
const ALL = ['Fleet', 'Usage', 'Fuel', 'Schedule', 'Job', 'Report'] as const;

export const equipmentOpsApi = createApi({
  reducerPath: 'equipmentOpsApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/equipment-ops`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      headers.set('Accept', 'application/json');
      return headers;
    },
  }),
  tagTypes: [...ALL],
  endpoints: (b) => ({
    getFleet: b.query<{ data: FleetItem[] }, { status?: string; search?: string } | void>({
      query: (p) => ({ url: '/fleet', params: clean(p) }),
      providesTags: ['Fleet'],
    }),
    updateDetails: b.mutation<unknown, { id: number } & Partial<Pick<FleetItem, 'registration_no' | 'make_model' | 'fuel_type' | 'meter_unit' | 'current_meter'>>>({
      query: ({ id, ...body }) => ({ url: `/equipment/${id}/details`, method: 'PATCH', body }),
      invalidatesTags: ['Fleet'],
    }),
    assignOperator: b.mutation<unknown, { id: number; operator_name: string; licence_no?: string; from_date: string }>({
      query: ({ id, ...body }) => ({ url: `/equipment/${id}/operators`, method: 'POST', body }),
      invalidatesTags: ['Fleet'],
    }),
    getUsageLogs: b.query<Paginated<UsageLog>, { equipment_id?: number; project_id?: number; page?: number } | void>({
      query: (p) => ({ url: '/usage-logs', params: clean(p) }),
      providesTags: ['Usage'],
    }),
    logUsage: b.mutation<unknown, { id: number; log_date: string; start_meter?: number; end_meter: number; idle_hours?: number; operator_name?: string; work_description?: string }>({
      query: ({ id, ...body }) => ({ url: `/equipment/${id}/usage-logs`, method: 'POST', body }),
      invalidatesTags: ['Usage', 'Fleet', 'Report', 'Schedule'],
    }),
    getFuelLogs: b.query<Paginated<FuelLog>, { equipment_id?: number; project_id?: number; page?: number } | void>({
      query: (p) => ({ url: '/fuel-logs', params: clean(p) }),
      providesTags: ['Fuel'],
    }),
    logFuel: b.mutation<unknown, { id: number; log_date: string; quantity: number; rate: number; meter_reading?: number; vendor?: string }>({
      query: ({ id, ...body }) => ({ url: `/equipment/${id}/fuel-logs`, method: 'POST', body }),
      invalidatesTags: ['Fuel', 'Fleet', 'Report'],
    }),
    getSchedules: b.query<{ data: MaintenanceSchedule[] }, void>({
      query: () => '/schedules',
      providesTags: ['Schedule'],
    }),
    getDue: b.query<{ data: MaintenanceSchedule[] }, void>({
      query: () => '/schedules/due',
      providesTags: ['Schedule', 'Job'],
    }),
    createSchedule: b.mutation<unknown, { id: number; task: string; interval_type: 'days' | 'meter'; interval_value: number; last_done_date?: string; last_done_meter?: number }>({
      query: ({ id, ...body }) => ({ url: `/equipment/${id}/schedules`, method: 'POST', body }),
      invalidatesTags: ['Schedule'],
    }),
    getJobs: b.query<Paginated<MaintenanceJob>, { status?: string; type?: string; equipment_id?: number; page?: number } | void>({
      query: (p) => ({ url: '/jobs', params: clean(p) }),
      providesTags: ['Job'],
    }),
    raiseJob: b.mutation<{ data: MaintenanceJob }, { id: number; type: JobType; description: string; maintenance_schedule_id?: number; vendor?: string }>({
      query: ({ id, ...body }) => ({ url: `/equipment/${id}/jobs`, method: 'POST', body }),
      invalidatesTags: ['Job', 'Fleet'],
    }),
    startJob: b.mutation<unknown, number>({
      query: (id) => ({ url: `/jobs/${id}/start`, method: 'PATCH' }),
      invalidatesTags: ['Job', 'Fleet'],
    }),
    completeJob: b.mutation<unknown, { id: number; work_done: string; labour_cost?: number; parts_cost?: number; vendor?: string }>({
      query: ({ id, ...body }) => ({ url: `/jobs/${id}/complete`, method: 'PATCH', body }),
      invalidatesTags: [...ALL],
    }),
    getUtilization: b.query<{ period: { from: string; to: string; shift_hours: number }; data: UtilizationRow[] }, { from?: string; to?: string; project_id?: number } | void>({
      query: (p) => ({ url: '/reports/utilization', params: clean(p) }),
      providesTags: ['Report'],
    }),
  }),
});

export const {
  useGetFleetQuery,
  useUpdateDetailsMutation,
  useAssignOperatorMutation,
  useGetUsageLogsQuery,
  useLogUsageMutation,
  useGetFuelLogsQuery,
  useLogFuelMutation,
  useGetSchedulesQuery,
  useGetDueQuery,
  useCreateScheduleMutation,
  useGetJobsQuery,
  useRaiseJobMutation,
  useStartJobMutation,
  useCompleteJobMutation,
  useGetUtilizationQuery,
} = equipmentOpsApi;
