import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface InventoryUiState {
  selectedProjectId: number | null;
}

const initialState: InventoryUiState = { selectedProjectId: null };

const inventoryUiSlice = createSlice({
  name: 'inventoryUi',
  initialState,
  reducers: {
    selectProject: (state, action: PayloadAction<number | null>) => {
      state.selectedProjectId = action.payload;
    },
  },
});

export const { selectProject } = inventoryUiSlice.actions;
export default inventoryUiSlice.reducer;
