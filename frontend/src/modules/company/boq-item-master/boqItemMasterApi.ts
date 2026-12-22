import { API_BASE_URL } from '../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

// ----------------------------------------------------------------
// Types — matches the columns in your query exactly:
// id, code, name, category, description, unit, default_specification,
// status, created_at, updated_at, deleted_at (soft deletes)
// ----------------------------------------------------------------
export type BoqItemMasterStatus = 'active' | 'inactive';

export interface BoqItemMaster {
  id: number;
  code: string;
  name: string;
  category: string | null;
  description: string | null;
  unit: string;
  default_rate: number | null;
  default_specification: string | null;
  status: BoqItemMasterStatus;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CreateBoqItemMasterPayload {
  code: string;
  name: string;
  category?: string;
  description?: string;
  unit: string;
  default_rate?: number;
  default_specification?: string;
  status?: BoqItemMasterStatus;
}

export type UpdateBoqItemMasterPayload = Partial<CreateBoqItemMasterPayload>;

export interface BoqItemMasterFilters {
  category?: string;
  status?: BoqItemMasterStatus;
  search?: string;
  with_trashed?: boolean;
  page?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}

// ----------------------------------------------------------------
// API slice — adjust `baseUrl` below if this doesn't live under
// Estimation in your actual routes (e.g. move it to its own module).
// ----------------------------------------------------------------
export const boqItemMasterApi = createApi({
  reducerPath: 'boqItemMasterApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/estimation/boq-item-masters`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['BoqItemMaster'],
  endpoints: (builder) => ({
    // GET /boq-item-masters?search=&category=&status=&page=
    getBoqItemMasters: builder.query<PaginatedResponse<BoqItemMaster>, BoqItemMasterFilters | void>({
      query: (filters) => ({ url: '/', params: filters ?? {} }),
      providesTags: (result) =>
        result
          ? [
              ...result.data.map((item) => ({ type: 'BoqItemMaster' as const, id: item.id })),
              { type: 'BoqItemMaster', id: 'LIST' },
            ]
          : [{ type: 'BoqItemMaster', id: 'LIST' }],
    }),

    // GET /boq-item-masters/{id}
    getBoqItemMaster: builder.query<BoqItemMaster, number>({
      query: (id) => `/${id}`,
      transformResponse: (response: { data: BoqItemMaster }) => response.data,
      providesTags: (_r, _e, id) => [{ type: 'BoqItemMaster', id }],
    }),

    // POST /boq-item-masters
    createBoqItemMaster: builder.mutation<BoqItemMaster, CreateBoqItemMasterPayload>({
      query: (body) => ({ url: '/', method: 'POST', body }),
      invalidatesTags: [{ type: 'BoqItemMaster', id: 'LIST' }],
    }),

    // PATCH /boq-item-masters/{id}
    updateBoqItemMaster: builder.mutation<BoqItemMaster, { id: number; payload: UpdateBoqItemMasterPayload }>({
      query: ({ id, payload }) => ({ url: `/${id}`, method: 'PATCH', body: payload }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'BoqItemMaster', id },
        { type: 'BoqItemMaster', id: 'LIST' },
      ],
    }),

    // DELETE /boq-item-masters/{id} — soft delete (sets deleted_at), matches the schema
    deleteBoqItemMaster: builder.mutation<void, number>({
      query: (id) => ({ url: `/${id}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'BoqItemMaster', id },
        { type: 'BoqItemMaster', id: 'LIST' },
      ],
    }),

    // PATCH /boq-item-masters/{id}/restore — undo a soft delete
    restoreBoqItemMaster: builder.mutation<BoqItemMaster, number>({
      query: (id) => ({ url: `/${id}/restore`, method: 'PATCH' }),
      invalidatesTags: (_r, _e, id) => [
        { type: 'BoqItemMaster', id },
        { type: 'BoqItemMaster', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useGetBoqItemMastersQuery,
  useGetBoqItemMasterQuery,
  useCreateBoqItemMasterMutation,
  useUpdateBoqItemMasterMutation,
  useDeleteBoqItemMasterMutation,
  useRestoreBoqItemMasterMutation,
} = boqItemMasterApi;
