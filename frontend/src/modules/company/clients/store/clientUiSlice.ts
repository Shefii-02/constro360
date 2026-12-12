import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { ClientStatus } from '../types/client.types';

interface ClientUiState {
  search: string;
  statusFilter: ClientStatus | 'all';
  clientTypeFilter: string | 'all';
  page: number;
}

const initialState: ClientUiState = {
  search: '',
  statusFilter: 'all',
  clientTypeFilter: 'all',
  page: 1,
};

const clientUiSlice = createSlice({
  name: 'clientUi',
  initialState,
  reducers: {
    setSearch(state, action: PayloadAction<string>) {
      state.search = action.payload;
      state.page = 1; // any filter change resets pagination
    },
    setStatusFilter(state, action: PayloadAction<ClientUiState['statusFilter']>) {
      state.statusFilter = action.payload;
      state.page = 1;
    },
    setClientTypeFilter(state, action: PayloadAction<string>) {
      state.clientTypeFilter = action.payload;
      state.page = 1;
    },
    setPage(state, action: PayloadAction<number>) {
      state.page = action.payload;
    },
    resetFilters() {
      return initialState;
    },
  },
});

export const { setSearch, setStatusFilter, setClientTypeFilter, setPage, resetFilters } = clientUiSlice.actions;
export const clientUiReducer = clientUiSlice.reducer;

// ASSUMPTION: register both reducers in your root store, e.g.:
//   [clientApi.reducerPath]: clientApi.reducer,
//   clientUi: clientUiReducer,
// and add clientApi.middleware to the middleware chain, same as leadsApi.
