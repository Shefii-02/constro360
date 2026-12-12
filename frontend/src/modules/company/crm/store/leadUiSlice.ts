import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { LeadFilters, LeadTab } from '../types/lead.types';

/**
 * UI-only state for the Leads screen (filters, selected row, modal state).
 * Server data itself lives in RTK Query's cache (leadApi), not here —
 * keeps this slice small and avoids duplicating server state in Redux.
 */
interface LeadUiState {
  activeTab: LeadTab;
  filters: LeadFilters;
  selectedLeadId: number | null;
  isFormOpen: boolean;
}

const initialState: LeadUiState = {
    activeTab: 'all',
   filters: { page: 1, per_page: 20 },
  selectedLeadId: null,
  isFormOpen: false,
};

const leadUiSlice = createSlice({
  name: 'leadUi',
  initialState,
  reducers: {
    setActiveTab: (state, action: PayloadAction<LeadTab>) => {
      state.activeTab = action.payload;
      // Clear any tab-scoped filters so the new tab's overrides take effect
      state.filters = {
        ...state.filters,
        page: 1,
        status: undefined,
        status_in: undefined,
        assignment: undefined,
        existing_client: undefined,
      };
    },
    setFilters: (state, action: PayloadAction<LeadFilters>) => {
     state.filters = {
        ...state.filters,
        ...action.payload,
        page: action.payload.page ?? 1,
      };
    },
      resetFilters: (state) => {
      state.filters = { page: 1, per_page: state.filters.per_page ?? 20 };
    },
    selectLead: (state, action: PayloadAction<number | null>) => {
      state.selectedLeadId = action.payload;
    },
    openForm: (state) => {
      state.isFormOpen = true;
    },
    closeForm: (state) => {
      state.isFormOpen = false;
    },
  },
});

export const { setFilters, selectLead, openForm, closeForm,setActiveTab } = leadUiSlice.actions;
export default leadUiSlice.reducer;
