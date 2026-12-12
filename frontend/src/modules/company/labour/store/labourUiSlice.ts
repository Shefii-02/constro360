import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface LabourUiState {
  selectedLabourerId: number | null;
}

const initialState: LabourUiState = { selectedLabourerId: null };

const labourUiSlice = createSlice({
  name: 'labourUi',
  initialState,
  reducers: {
    selectLabourer: (state, action: PayloadAction<number | null>) => {
      state.selectedLabourerId = action.payload;
    },
  },
});

export const { selectLabourer } = labourUiSlice.actions;
export default labourUiSlice.reducer;
