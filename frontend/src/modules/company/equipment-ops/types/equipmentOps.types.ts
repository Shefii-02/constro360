export interface Paginated<T> {
  data: T[];
  current_page: number;
  last_page: number;
  total: number;
}

export type EquipmentStatus = 'available' | 'in_use' | 'maintenance' | 'retired';
export type MeterUnit = 'hours' | 'km';

export interface FleetItem {
  id: number;
  code: string;
  name: string;
  registration_no: string | null;
  make_model: string | null;
  ownership_type: string;
  status: EquipmentStatus;
  fuel_type: 'diesel' | 'petrol' | 'electric' | 'none';
  meter_unit: MeterUnit;
  current_meter: number;
  project: { id: number; name: string } | null;
  operator: { name: string; licence_no: string | null } | null;
  open_jobs: number;
}

type EquipRef = { id: number; code: string; name: string };

export interface UsageLog {
  id: number;
  log_date: string;
  start_meter: number;
  end_meter: number;
  worked: number;
  idle_hours: number;
  operator_name: string | null;
  work_description: string | null;
  equipment: EquipRef & { meter_unit: MeterUnit };
  project: { id: number; name: string } | null;
}

export interface FuelLog {
  id: number;
  log_date: string;
  quantity: number;
  rate: number;
  amount: number;
  meter_reading: number | null;
  vendor: string | null;
  equipment: EquipRef;
  project: { id: number; name: string } | null;
}

export interface MaintenanceSchedule {
  id: number;
  equipment_id: number;
  task: string;
  interval_type: 'days' | 'meter';
  interval_value: number;
  last_done_date: string | null;
  last_done_meter: number | null;
  next_due_date: string | null;
  next_due_meter: number | null;
  is_active: boolean;
  equipment: EquipRef & { current_meter: number; meter_unit: MeterUnit };
  remaining?: number;
  overdue?: boolean;
  has_open_job?: boolean;
}

export type JobType = 'preventive' | 'corrective' | 'breakdown';

export interface MaintenanceJob {
  id: number;
  job_no: string;
  type: JobType;
  status: 'open' | 'in_progress' | 'completed';
  description: string;
  work_done: string | null;
  reported_at: string;
  started_at: string | null;
  completed_at: string | null;
  meter_reading: number | null;
  labour_cost: number;
  parts_cost: number;
  total_cost: number;
  downtime_hours: number;
  vendor: string | null;
  equipment: EquipRef;
  schedule: { id: number; task: string } | null;
  reporter: { id: number; name: string } | null;
}

export interface UtilizationRow {
  equipment_id: number;
  code: string;
  name: string;
  status: EquipmentStatus;
  meter_unit: MeterUnit;
  worked: number;
  idle_hours: number;
  days_logged: number;
  utilization_percent: number | null;
  breakdown_hours: number;
  fuel_quantity: number;
  fuel_cost: number;
  fuel_per_unit: number | null;
  maintenance_cost: number;
  maintenance_jobs: number;
  operating_cost: number;
  cost_per_unit: number | null;
}
