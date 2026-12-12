export type LabourerStatus = 'active' | 'inactive';
export type AttendanceStatus = 'present' | 'absent' | 'half_day';
export type WageStatus = 'pending' | 'paid';

export interface SkillCategory {
  id: number;
  name: string;
}

export interface Labourer {
  id: number;
  name: string;
  phone: string | null;
  id_proof_no: string | null;
  join_date: string | null;
  status: LabourerStatus;
  skill_category?: SkillCategory | null;
  // What the API actually returns for skills.
  primary_skill?: { id: number; name: string } | null;
  skills?: { id: number; name: string }[];
  // Present on a project roster (labourer list filtered by project_id).
  attendance_days?: number;
  last_attended?: string | null;
}

export interface CreateLabourerPayload {
  name: string;
  phone?: string;
  skill_category_id?: number;
  id_proof_no?: string;
  join_date?: string;
}

export interface MarkAttendancePayload {
  labourer_ids: number[];
  project_id: number;
  date: string;
  shift_id?: number;
  status: AttendanceStatus;
}

export interface Wage {
  id: number;
  labourer_id: number;
  period_start: string;
  period_end: string;
  base_amount: number;
  overtime_amount: number;
  deductions: number;
  net_amount: number;
  status: WageStatus;
  paid_at: string | null;
}

export interface CreateWagePayload {
  labourer_id: number;
  period_start: string;
  period_end: string;
  base_amount: number;
  overtime_amount?: number;
  deductions?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}
