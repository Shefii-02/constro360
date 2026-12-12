import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface DmsUiState {
  selectedDocumentId: number | null;
}

const initialState: DmsUiState = { selectedDocumentId: null };

const dmsUiSlice = createSlice({
  name: 'dmsUi',
  initialState,
  reducers: {
    selectDocument: (state, action: PayloadAction<number | null>) => {
      state.selectedDocumentId = action.payload;
    },
  },
});

export const { selectDocument } = dmsUiSlice.actions;
export default dmsUiSlice.reducer;
