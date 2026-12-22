import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type {
  Material,
  CreateMaterialPayload,
  SiteInventoryRow,
  StockTransactionPayload,
  MaterialTransferPayload,
  PaginatedResponse,
} from '../types/inventory.types';

export const inventoryApi = createApi({
  reducerPath: 'inventoryApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/inventory`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['Material', 'SiteInventory'],
  endpoints: (builder) => ({
    getMaterials: builder.query<PaginatedResponse<Material>, { category_id?: number; search?: string } | void>({
      query: (filters) => ({ url: '/materials', params: filters ?? {} }),
      providesTags: [{ type: 'Material', id: 'LIST' }],
    }),

    createMaterial: builder.mutation<Material, CreateMaterialPayload>({
      query: (body) => ({ url: '/materials', method: 'POST', body }),
      invalidatesTags: [{ type: 'Material', id: 'LIST' }],
    }),

    getSiteInventory: builder.query<SiteInventoryRow[], { project_id: number }>({
      query: (params) => ({ url: '/site-inventory', params }),
      // The API wraps collections as { data: [...] }.
      transformResponse: (r: SiteInventoryRow[] | { data: SiteInventoryRow[] }) => (Array.isArray(r) ? r : r.data ?? []),
      providesTags: [{ type: 'SiteInventory', id: 'LIST' }],
    }),

    recordReceipt: builder.mutation<void, StockTransactionPayload>({
      query: (body) => ({ url: '/site-inventory/receipts', method: 'POST', body }),
      invalidatesTags: [{ type: 'SiteInventory', id: 'LIST' }],
    }),

    recordConsumption: builder.mutation<void, StockTransactionPayload>({
      query: (body) => ({ url: '/site-inventory/consumption', method: 'POST', body }),
      invalidatesTags: [{ type: 'SiteInventory', id: 'LIST' }],
    }),

    transferMaterial: builder.mutation<void, MaterialTransferPayload>({
      query: (body) => ({ url: '/transfers', method: 'POST', body }),
      invalidatesTags: [{ type: 'SiteInventory', id: 'LIST' }],
    }),
  }),
});

export const {
  useGetMaterialsQuery,
  useCreateMaterialMutation,
  useGetSiteInventoryQuery,
  useRecordReceiptMutation,
  useRecordConsumptionMutation,
  useTransferMaterialMutation,
} = inventoryApi;
