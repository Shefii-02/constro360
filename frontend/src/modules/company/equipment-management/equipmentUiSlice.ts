import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type EquipmentDrawerMode =
  | {
      type: 'add';
    }
  | {
      type: 'view';
      id: number;
    }
  | {
      type: 'edit';
      id: number;
    }
  | null;

export type EquipmentRateDrawer =
  | {
      equipmentId: number;
    }
  | null;

interface EquipmentUiState {
  drawer: EquipmentDrawerMode;
  rateDrawer: EquipmentRateDrawer;
  selectedEquipmentId: number | null;

  search: string;
  categoryId: number | '';
  ownershipType: '' | 'owned' | 'rented' | 'leased';
  status:
    | ''
    | 'available'
    | 'in_use'
    | 'maintenance'
    | 'retired';

  page: number;
}

const initialState: EquipmentUiState = {
  drawer: null,
  rateDrawer: null,
  selectedEquipmentId: null,

  search: '',
  categoryId: '',
  ownershipType: '',
  status: '',

  page: 1,
};

const equipmentUiSlice = createSlice({
  name: 'equipmentUi',
  initialState,

  reducers: {
    openAddEquipment(state) {
      state.drawer = {
        type: 'add',
      };
    },

    openViewEquipment(
      state,
      action: PayloadAction<number>
    ) {
      state.drawer = {
        type: 'view',
        id: action.payload,
      };

      state.selectedEquipmentId =
        action.payload;
    },

    openEditEquipment(
      state,
      action: PayloadAction<number>
    ) {
      state.drawer = {
        type: 'edit',
        id: action.payload,
      };

      state.selectedEquipmentId =
        action.payload;
    },

    closeEquipmentDrawer(state) {
      state.drawer = null;
    },

    openEquipmentRates(
      state,
      action: PayloadAction<number>
    ) {
      state.rateDrawer = {
        equipmentId: action.payload,
      };

      state.selectedEquipmentId =
        action.payload;
    },

    closeEquipmentRates(state) {
      state.rateDrawer = null;
    },

    setSearch(
      state,
      action: PayloadAction<string>
    ) {
      state.search = action.payload;
      state.page = 1;
    },

    setCategory(
      state,
      action: PayloadAction<number | ''>
    ) {
      state.categoryId = action.payload;
      state.page = 1;
    },

    setOwnershipType(
      state,
      action: PayloadAction<
        EquipmentUiState['ownershipType']
      >
    ) {
      state.ownershipType =
        action.payload;

      state.page = 1;
    },

    setStatus(
      state,
      action: PayloadAction<
        EquipmentUiState['status']
      >
    ) {
      state.status =
        action.payload;

      state.page = 1;
    },

    setPage(
      state,
      action: PayloadAction<number>
    ) {
      state.page = action.payload;
    },

    resetFilters(state) {
      state.search = '';
      state.categoryId = '';
      state.ownershipType = '';
      state.status = '';
      state.page = 1;
    },
  },
});

export const {
  openAddEquipment,
  openViewEquipment,
  openEditEquipment,
  closeEquipmentDrawer,
  openEquipmentRates,
  closeEquipmentRates,
  setSearch,
  setCategory,
  setOwnershipType,
  setStatus,
  setPage,
  resetFilters,
} = equipmentUiSlice.actions;

export default equipmentUiSlice.reducer;