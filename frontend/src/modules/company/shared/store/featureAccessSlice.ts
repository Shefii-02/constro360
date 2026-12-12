import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { FeatureFlags } from '../types/featureAccess.types';

interface FeatureAccessState extends FeatureFlags {
  loaded: boolean;
}

const STORAGE_KEY = 'feature_access_state';

const defaultState: FeatureAccessState = {
  modules: {},
  features: {},
  permissions: [],
  loaded: false,
};

function loadStoredFeatureAccessState(): FeatureAccessState {
  if (typeof window === 'undefined') {
    return defaultState;
  }

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return defaultState;
    }

    const parsed = JSON.parse(stored) as Partial<FeatureAccessState> | null;
    if (!parsed) {
      return defaultState;
    }

    return {
      modules: parsed.modules ?? {},
      features: parsed.features ?? {},
      permissions: parsed.permissions ?? [],
      loaded: Boolean(parsed.modules || parsed.features || parsed.permissions?.length),
    };
  } catch {
    return defaultState;
  }
}

const initialState: FeatureAccessState = loadStoredFeatureAccessState();

const featureAccessSlice = createSlice({
  name: 'featureAccess',
  initialState,
  reducers: {
    setFeatureFlags: (state, action: PayloadAction<FeatureFlags>) => {
      state.modules = action.payload.modules;
      state.features = action.payload.features;
      state.permissions = action.payload.permissions;
      state.loaded = true;

      if (typeof window !== 'undefined') {
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            modules: state.modules,
            features: state.features,
            permissions: state.permissions,
            loaded: true,
          })
        );
      }
    },
  },
});

export const { setFeatureFlags } = featureAccessSlice.actions;
export default featureAccessSlice.reducer;
