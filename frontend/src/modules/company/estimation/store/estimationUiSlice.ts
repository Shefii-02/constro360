import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface EstimationUiState {
  selectedBoqId: number | null;
  selectedEstimateId: number | null;
  search: string;
  status: string | null;
  selectedItemIds: number[];
}

const initialState: EstimationUiState = {
  selectedBoqId: null,
  selectedEstimateId: null,
  search: '',
  status: null,
  selectedItemIds: [],
};

const estimationUiSlice = createSlice({
  name: 'estimationUi',
  initialState,
  reducers: {
    selectBoq(state, action: PayloadAction<number | null>) {
      state.selectedBoqId = action.payload;
    },
    selectEstimate(state, action: PayloadAction<number | null>) {
      state.selectedEstimateId = action.payload;
    },
    setSearch(state, action: PayloadAction<string>) {
      state.search = action.payload;
    },
    setStatus(state, action: PayloadAction<string | null>) {
      state.status = action.payload;
    },
    setSelectedItemIds(state, action: PayloadAction<number[]>) {
      state.selectedItemIds = action.payload;
    },
    clearSelectedItems(state) {
      state.selectedItemIds = [];
    },
  },
});

export const {
  selectBoq,
  selectEstimate,
  setSearch,
  setStatus,
  setSelectedItemIds,
  clearSelectedItems,
} = estimationUiSlice.actions;

export default estimationUiSlice.reducer;
