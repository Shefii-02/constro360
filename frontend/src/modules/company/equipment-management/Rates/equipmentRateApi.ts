import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

// ----------------------------------------------------------------
// Matches: SELECT id, equipment_id, rate, effective_from,
// effective_to, source, notes, status, created_at, updated_at
// FROM equipment_rates
// NOTE: no `deleted_at` in this table — delete here is permanent
// (no restore endpoint, unlike the equipment table).
// ----------------------------------------------------------------
// Worked out by the server from effective dates: the latest rate that has started is active.
export type EquipmentRateStatus = 'active' | 'superseded' | 'scheduled' | 'inactive';
export type EquipmentRateSource = 'contract' | 'market' | 'internal' | 'other';

export interface EquipmentRate {
  id: number;
  equipment_id: number;
  rate: number;
  effective_from: string;
  effective_to: string | null;
  source: EquipmentRateSource | string;
  notes: string | null;
  status: EquipmentRateStatus;
  created_at: string;
  updated_at: string;
}

export interface CreateEquipmentRatePayload {
  equipment_id: number;
  rate: number;
  effective_from: string;
  effective_to?: string;
  source: string;
  notes?: string;
  status?: EquipmentRateStatus;
}

export type UpdateEquipmentRatePayload = Partial<CreateEquipmentRatePayload>;

export interface EquipmentRateFilters {
  equipment_id?: number;
  status?: EquipmentRateStatus;
  page?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}

export const equipmentRateApi = createApi({
  reducerPath: 'equipmentRateApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/equipment/equipment-rates`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['EquipmentRate'],
  endpoints: (builder) => ({
    // GET /equipment-rates?equipment_id=&status=&page=
    getEquipmentRates: builder.query<PaginatedResponse<EquipmentRate>, EquipmentRateFilters | void>({
      query: (filters) => ({ url: '/', params: filters ?? {} }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map((r) => ({ type: 'EquipmentRate' as const, id: r.id })),
              { type: 'EquipmentRate', id: 'LIST' },
            ]
          : [{ type: 'EquipmentRate', id: 'LIST' }],
    }),

    getEquipmentRate: builder.query<EquipmentRate, number>({
      query: (id) => `/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'EquipmentRate', id }],
    }),

    createEquipmentRate: builder.mutation<EquipmentRate, CreateEquipmentRatePayload>({
      query: (body) => ({ url: '/', method: 'POST', body }),
      invalidatesTags: [{ type: 'EquipmentRate', id: 'LIST' }],
    }),

    updateEquipmentRate: builder.mutation<
      EquipmentRate,
      { id: number; payload: UpdateEquipmentRatePayload }
    >({
      query: ({ id, payload }) => ({ url: `/${id}`, method: 'PATCH', body: payload }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'EquipmentRate', id },
        { type: 'EquipmentRate', id: 'LIST' },
      ],
    }),

    // hard delete — no deleted_at column on this table
    deleteEquipmentRate: builder.mutation<void, number>({
      query: (id) => ({ url: `/${id}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'EquipmentRate', id },
        { type: 'EquipmentRate', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useGetEquipmentRatesQuery,
  useGetEquipmentRateQuery,
  useCreateEquipmentRateMutation,
  useUpdateEquipmentRateMutation,
  useDeleteEquipmentRateMutation,
} = equipmentRateApi;
