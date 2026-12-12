import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface ApprovalUiState {
  selectedRequestId: number | null;
}

const initialState: ApprovalUiState = { selectedRequestId: null };

const approvalUiSlice = createSlice({
  name: 'approvalUi',
  initialState,
  reducers: {
    selectRequest: (state, action: PayloadAction<number | null>) => {
      state.selectedRequestId = action.payload;
    },
  },
});

export const { selectRequest } = approvalUiSlice.actions;
export default approvalUiSlice.reducer;
