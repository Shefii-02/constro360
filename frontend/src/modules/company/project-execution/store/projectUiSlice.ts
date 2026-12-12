import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { ProjectStatus } from '../types/project.types';

interface ProjectUiState {
  filters: { status?: ProjectStatus; client_id?: number; search?: string };
  selectedProjectId: number | null;
}

const initialState: ProjectUiState = {
  filters: {},
  selectedProjectId: null,
};

const projectUiSlice = createSlice({
  name: 'projectUi',
  initialState,
  reducers: {
    setFilters: (state, action: PayloadAction<ProjectUiState['filters']>) => {
      state.filters = action.payload;
    },
    selectProject: (state, action: PayloadAction<number | null>) => {
      state.selectedProjectId = action.payload;
    },
  },
});

export const { setFilters, selectProject } = projectUiSlice.actions;
export default projectUiSlice.reducer;
