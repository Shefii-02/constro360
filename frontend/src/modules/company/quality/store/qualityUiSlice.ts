import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface QualityUiState {
  selectedInspectionId: number | null;
}

const initialState: QualityUiState = { selectedInspectionId: null };

const qualityUiSlice = createSlice({
  name: 'qualityUi',
  initialState,
  reducers: {
    selectInspection: (state, action: PayloadAction<number | null>) => {
      state.selectedInspectionId = action.payload;
    },
  },
});

export const { selectInspection } = qualityUiSlice.actions;
export default qualityUiSlice.reducer;
