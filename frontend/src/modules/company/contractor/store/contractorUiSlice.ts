import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface ContractorUiState {
  selectedContractorId: number | null;
}

const initialState: ContractorUiState = { selectedContractorId: null };

const contractorUiSlice = createSlice({
  name: 'contractorUi',
  initialState,
  reducers: {
    selectContractor: (state, action: PayloadAction<number | null>) => {
      state.selectedContractorId = action.payload;
    },
  },
});

export const { selectContractor } = contractorUiSlice.actions;
export default contractorUiSlice.reducer;
