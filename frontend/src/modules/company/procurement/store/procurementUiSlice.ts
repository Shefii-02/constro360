import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface ProcurementUiState {
  selectedPoId: number | null;
}

const initialState: ProcurementUiState = { selectedPoId: null };

const procurementUiSlice = createSlice({
  name: 'procurementUi',
  initialState,
  reducers: {
    selectPo: (state, action: PayloadAction<number | null>) => {
      state.selectedPoId = action.payload;
    },
  },
});

export const { selectPo } = procurementUiSlice.actions;
export default procurementUiSlice.reducer;
