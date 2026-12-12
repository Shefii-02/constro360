import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface FinanceUiState {
  selectedInvoiceId: number | null;
}

const initialState: FinanceUiState = { selectedInvoiceId: null };

const financeUiSlice = createSlice({
  name: 'financeUi',
  initialState,
  reducers: {
    selectInvoice: (state, action: PayloadAction<number | null>) => {
      state.selectedInvoiceId = action.payload;
    },
  },
});

export const { selectInvoice } = financeUiSlice.actions;
export default financeUiSlice.reducer;
