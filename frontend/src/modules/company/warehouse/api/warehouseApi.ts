import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type {
  AgingReport, LineItem, Movement, PaginatedResponse, ReorderAlert, Reservation, StockCount, StockRow,
  Transfer, Warehouse, WarehouseBin, WarehouseKpi,
} from '../types/warehouse.types';

type Wid = { warehouse_id?: number } | void;
const params = (p: object | void) => Object.fromEntries(Object.entries(p ?? {}).filter(([, v]) => v !== undefined && v !== ''));

// Any stock-changing call invalidates these so every tab stays consistent.
const STOCK_TAGS = ['Stock', 'Movement', 'Report', 'Reservation'] as const;

export const warehouseApi = createApi({
  reducerPath: 'warehouseApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/warehouse`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      headers.set('Accept', 'application/json');
      return headers;
    },
  }),
  tagTypes: ['Warehouse', 'Stock', 'Movement', 'Transfer', 'Reservation', 'Count', 'Report'],
  endpoints: (b) => ({
    // ---- structure
    getWarehouses: b.query<{ data: Warehouse[] }, { type?: string } | void>({
      query: (p) => ({ url: '/warehouses', params: params(p) }),
      providesTags: ['Warehouse'],
    }),
    getWarehouse: b.query<{ data: Warehouse }, number>({
      query: (id) => `/warehouses/${id}`,
      providesTags: ['Warehouse'],
    }),
    saveWarehouse: b.mutation<{ data: Warehouse }, Partial<Warehouse>>({
      query: ({ id, ...body }) => (id ? { url: `/warehouses/${id}`, method: 'PATCH', body } : { url: '/warehouses', method: 'POST', body }),
      invalidatesTags: ['Warehouse', 'Report'],
    }),
    createBin: b.mutation<{ data: WarehouseBin }, { warehouse_id: number; code: string; zone?: string; rack?: string; capacity?: number | null }>({
      query: ({ warehouse_id, ...body }) => ({ url: `/warehouses/${warehouse_id}/bins`, method: 'POST', body }),
      invalidatesTags: ['Warehouse', 'Report'],
    }),

    // ---- stock & operations
    getStock: b.query<{ data: StockRow[] }, { warehouse_id?: number; search?: string } | void>({
      query: (p) => ({ url: '/stock', params: params(p) }),
      providesTags: ['Stock'],
    }),
    getMovements: b.query<PaginatedResponse<Movement>, { warehouse_id?: number; type?: string; page?: number } | void>({
      query: (p) => ({ url: '/movements', params: params(p) }),
      providesTags: ['Movement'],
    }),
    receiveGoods: b.mutation<unknown, { warehouse_id: number; items: LineItem[]; remarks?: string; reference_type?: string; reference_id?: number }>({
      query: (body) => ({ url: '/receipts', method: 'POST', body }),
      invalidatesTags: [...STOCK_TAGS],
    }),
    dispatchGoods: b.mutation<unknown, { warehouse_id: number; project_id?: number; items: LineItem[]; remarks?: string }>({
      query: (body) => ({ url: '/dispatches', method: 'POST', body }),
      invalidatesTags: [...STOCK_TAGS],
    }),
    adjustStock: b.mutation<unknown, { warehouse_id: number; material_id: number; bin_id?: number | null; quantity: number; reason: string }>({
      query: (body) => ({ url: '/adjustments', method: 'POST', body }),
      invalidatesTags: [...STOCK_TAGS],
    }),

    // ---- reservations
    getReservations: b.query<PaginatedResponse<Reservation>, { warehouse_id?: number; status?: string } | void>({
      query: (p) => ({ url: '/reservations', params: params(p) }),
      providesTags: ['Reservation'],
    }),
    reserveStock: b.mutation<{ data: Reservation }, { warehouse_id: number; material_id: number; project_id?: number; quantity: number; needed_by?: string; remarks?: string }>({
      query: (body) => ({ url: '/reservations', method: 'POST', body }),
      invalidatesTags: [...STOCK_TAGS],
    }),
    releaseReservation: b.mutation<unknown, number>({
      query: (id) => ({ url: `/reservations/${id}/release`, method: 'PATCH' }),
      invalidatesTags: [...STOCK_TAGS],
    }),
    fulfilReservation: b.mutation<unknown, number>({
      query: (id) => ({ url: `/reservations/${id}/fulfil`, method: 'PATCH', body: {} }),
      invalidatesTags: [...STOCK_TAGS],
    }),

    // ---- transfers
    getTransfers: b.query<PaginatedResponse<Transfer>, { status?: string; warehouse_id?: number } | void>({
      query: (p) => ({ url: '/transfers', params: params(p) }),
      providesTags: ['Transfer'],
    }),
    requestTransfer: b.mutation<{ data: Transfer }, { from_warehouse_id: number; to_warehouse_id: number; needed_by?: string; remarks?: string; items: LineItem[] }>({
      query: (body) => ({ url: '/transfers', method: 'POST', body }),
      invalidatesTags: ['Transfer', 'Report'],
    }),
    transferAction: b.mutation<
      { data: Transfer },
      { id: number; action: 'approve' | 'reject' | 'dispatch' | 'receive' | 'cancel'; body?: Record<string, unknown> }
    >({
      query: ({ id, action, body }) => ({ url: `/transfers/${id}/${action}`, method: 'PATCH', body: body ?? {} }),
      invalidatesTags: ['Transfer', ...STOCK_TAGS],
    }),

    // ---- stock counts
    getStockCounts: b.query<PaginatedResponse<StockCount>, Wid>({
      query: (p) => ({ url: '/stock-counts', params: params(p) }),
      providesTags: ['Count'],
    }),
    getStockCount: b.query<{ data: StockCount }, number>({
      query: (id) => `/stock-counts/${id}`,
      providesTags: ['Count'],
    }),
    startStockCount: b.mutation<{ data: StockCount }, { warehouse_id: number; count_date: string; remarks?: string }>({
      query: (body) => ({ url: '/stock-counts', method: 'POST', body }),
      invalidatesTags: ['Count'],
    }),
    recordStockCount: b.mutation<{ data: StockCount }, { id: number; counted: Record<number, number> }>({
      query: ({ id, counted }) => ({ url: `/stock-counts/${id}`, method: 'PATCH', body: { counted } }),
      invalidatesTags: ['Count'],
    }),
    postStockCount: b.mutation<{ data: StockCount }, number>({
      query: (id) => ({ url: `/stock-counts/${id}/post`, method: 'PATCH' }),
      invalidatesTags: ['Count', ...STOCK_TAGS],
    }),

    // ---- reports
    getKpis: b.query<{ data: WarehouseKpi[] }, Wid>({
      query: (p) => ({ url: '/reports/kpis', params: params(p) }),
      providesTags: ['Report'],
    }),
    getReorderAlerts: b.query<{ data: ReorderAlert[] }, void>({
      query: () => '/reports/reorder-alerts',
      providesTags: ['Report'],
    }),
    getAging: b.query<{ data: AgingReport }, Wid>({
      query: (p) => ({ url: '/reports/aging', params: params(p) }),
      providesTags: ['Report'],
    }),
  }),
});

export const {
  useGetWarehousesQuery,
  useGetWarehouseQuery,
  useSaveWarehouseMutation,
  useCreateBinMutation,
  useGetStockQuery,
  useGetMovementsQuery,
  useReceiveGoodsMutation,
  useDispatchGoodsMutation,
  useAdjustStockMutation,
  useGetReservationsQuery,
  useReserveStockMutation,
  useReleaseReservationMutation,
  useFulfilReservationMutation,
  useGetTransfersQuery,
  useRequestTransferMutation,
  useTransferActionMutation,
  useGetStockCountsQuery,
  useGetStockCountQuery,
  useStartStockCountMutation,
  useRecordStockCountMutation,
  usePostStockCountMutation,
  useGetKpisQuery,
  useGetReorderAlertsQuery,
  useGetAgingQuery,
} = warehouseApi;
