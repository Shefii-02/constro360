import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface ProposalUiState {
  selectedProposalId: number | null;
}

const initialState: ProposalUiState = { selectedProposalId: null };

const proposalUiSlice = createSlice({
  name: 'proposalUi',
  initialState,
  reducers: {
    selectProposal: (state, action: PayloadAction<number | null>) => {
      state.selectedProposalId = action.payload;
    },
  },
});

export const { selectProposal } = proposalUiSlice.actions;
export default proposalUiSlice.reducer;
