export const WEATHER_OPTIONS = [
  { value: 'sunny', label: 'Sunny' },
  { value: 'partly_cloudy', label: 'Partly cloudy' },
  { value: 'cloudy', label: 'Cloudy' },
  { value: 'light_rain', label: 'Light rain' },
  { value: 'heavy_rain', label: 'Heavy rain' },
  { value: 'storm', label: 'Storm' },
  { value: 'fog', label: 'Fog' },
  { value: 'hot', label: 'Very hot' },
] as const;

export const HINDRANCE_TYPES = [
  { value: 'weather', label: 'Weather' },
  { value: 'material_shortage', label: 'Material shortage' },
  { value: 'labour_shortage', label: 'Labour shortage' },
  { value: 'equipment', label: 'Equipment' },
  { value: 'design_change', label: 'Design change' },
  { value: 'client', label: 'Client / approvals' },
  { value: 'permit', label: 'Permit / authority' },
  { value: 'other', label: 'Other' },
] as const;

export interface DprMaterialInput {
  material_id?: number | null;
  name: string;
  quantity: number;
  unit?: string;
}

export interface DprHindranceInput {
  type: string;
  description: string;
  hours_lost?: number;
}

export interface DprPayload {
  project_id: number;
  report_date: string;
  weather?: string;
  temperature_c?: number;
  labour_count?: number;
  progress_summary?: string;
  issues_summary?: string;
  next_day_plan?: string;
  materials?: DprMaterialInput[];
  hindrances?: DprHindranceInput[];
}

export interface DprMedia {
  id: number;
  type: 'photo' | 'video';
  caption: string | null;
  latitude: number | null;
  longitude: number | null;
  accuracy_m: number | null;
  captured_at: string | null;
  url: string;
}

export interface Dpr {
  id: number;
  project_id: number;
  report_date: string;
  weather: string | null;
  temperature_c: number | null;
  labour_count: number;
  progress_summary: string | null;
  issues_summary: string | null;
  next_day_plan: string | null;
  status: 'draft' | 'submitted';
  submitted_at: string | null;
  submitted_by?: { id: number; name: string } | null;
  materials?: (DprMaterialInput & { id: number })[];
  hindrances?: (DprHindranceInput & { id: number; hours_lost: number })[];
  media?: DprMedia[];
  materials_count?: number;
  hindrances_count?: number;
  media_count?: number;
  hours_lost?: number;
}

export interface DprPrefill {
  labour_count: number;
  materials: { material_id: number; name: string; unit: string | null; quantity: string }[];
  already_submitted: boolean;
}

export interface SiteMediaPayload {
  project_id: number;
  related_type: 'progress_update' | 'dpr' | 'task';
  related_id: number;
  file_url: string;
  type: 'photo' | 'video';
}

export interface SyncQueueItem {
  id: number;
  action_type: string;
  payload: Record<string, unknown>;
  status: 'pending' | 'synced' | 'failed';
  created_at: string;
}
