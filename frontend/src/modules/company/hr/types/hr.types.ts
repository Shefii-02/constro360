export interface Employee {
  id: number;
  user_id: number | null;
  employee_code: string;
  name: string;
  email: string | null;
  phone: string | null;
  gender: 'male' | 'female' | 'other' | null;
  date_of_birth: string | null;
  blood_group: string | null;
  join_date: string | null;
  probation_end_date: string | null;
  exit_date: string | null;
  department_id: number | null;
  designation_id: number | null;
  manager_id: number | null;
  shift_id: number | null;
  employment_type: 'full_time' | 'contract' | 'intern' | 'consultant';
  status: 'active' | 'on_notice' | 'resigned' | 'terminated' | 'inactive';
  work_location: string | null;
  is_field_staff: boolean | 0 | 1;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  pan: string | null;
  uan: string | null;
  bank_name: string | null;
  bank_account_no: string | null;
  bank_ifsc: string | null;
  notes: string | null;
  department?: string | null;
  designation?: string | null;
  shift?: string | null;
}

export interface EmployeeDetail extends Employee {
  manager: string | null;
  reports: { id: number; employee_code: string; name: string }[];
  leave_balances: { type: string; code: string; quota: number; used: number; balance: number }[];
  attendance_this_month: { present: number; half_day: number; late: number; worked_hours: number };
  salary: { basic: string; hra: string; allowances: string; pf_percent: string; professional_tax: string; tds: string; effective_from: string } | null;
  last_location: { lat: string; lng: string; recorded_at: string; battery_pct: number | null } | null;
}

export interface Paged<T> { data: T[]; meta: { current_page: number; last_page: number; per_page: number; total: number } }

export interface Department { id: number; name: string; code: string; description: string | null; employees?: number }
export interface Designation { id: number; title: string; department_id: number | null; level: number }
export interface Shift { id: number; name: string; start_time: string; end_time: string; grace_minutes: number; min_full_day_minutes: number; min_half_day_minutes: number }
export interface LeaveType { id: number; name: string; code: string; annual_quota: string | number; is_paid: boolean | 0 | 1; carry_forward: boolean | 0 | 1; active: boolean | 0 | 1 }
export interface Holiday { id: number; holiday_date: string; name: string; optional: boolean | 0 | 1 }

export interface AttendanceRecord {
  id: number; employee_id: number; date: string; check_in_at: string | null; check_out_at: string | null;
  check_in_lat: string | null; check_in_lng: string | null; check_in_in_geofence: boolean | 0 | 1 | null; check_in_distance_m: number | null;
  status: 'present' | 'half_day' | 'absent' | 'on_leave'; is_late: boolean | 0 | 1; worked_minutes: number; overtime_minutes: number;
  project_id: number | null; project?: string | null; source: string; notes: string | null;
}

export interface MonthStats {
  present: number; half_days: number; paid_leave: number; unpaid_leave: number; absent: number; offs: number; working_days: number;
  payable_days: number; lop_days: number; late: number; worked_hours: number; overtime_hours: number; days_elapsed: number;
}

export interface MyAttendance {
  employee: { id: number; name: string; employee_code: string; is_field_staff: boolean } | null;
  today?: AttendanceRecord | null;
  shift?: Shift | null;
  projects?: { id: number; project_code: string; name: string; site_latitude: string | null; site_longitude: string | null; geofence_radius_m: number }[];
  month?: MonthStats;
  recent?: AttendanceRecord[];
}

export type DayStatus = 'present' | 'half_day' | 'absent' | 'on_leave' | 'holiday' | 'weekly_off' | 'not_marked';
export interface BoardRow {
  employee_id: number; employee_code: string; name: string; department: string | null; is_field_staff: boolean; status: DayStatus; leave_type: string | null;
  is_late: boolean; check_in_at: string | null; check_out_at: string | null; worked_minutes: number; project: string | null;
  check_in_in_geofence: boolean | 0 | 1 | null; check_in_distance_m: number | null; source: string | null; check_in_lat: string | null; check_in_lng: string | null;
}
export interface BoardResponse {
  data: BoardRow[];
  summary: { date: string; total: number; present: number; half_day: number; late: number; on_leave: number; absent: number; not_marked: number; holiday: string | null; weekly_off: boolean; outside_geofence: number };
}
export interface SummaryRow extends MonthStats { id: number; employee_code: string; name: string; department: string | null }

export interface LeaveBalance { leave_type_id: number; name: string; code: string; is_paid: boolean; quota: number; used: number; pending: number; balance: number }
export interface LeaveRequest {
  id: number; employee_id: number; leave_type_id: number; from_date: string; to_date: string; half_day: boolean | 0 | 1; days: string | number; reason: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled'; decision_remarks: string | null; decided_by_name?: string | null; employee?: string; employee_code?: string; leave_type?: string; leave_code?: string; created_at: string;
}

export interface PayrollRun { id: number; month: string; status: 'draft' | 'finalized' | 'paid'; total_gross: string | number; total_deductions: string | number; total_net: string | number; employees?: number; paid_at: string | null; finalized_at: string | null }
export interface Payslip {
  id: number; employee_id: number; employee?: string; employee_code?: string; department?: string | null; month?: string; status?: string;
  days_in_month: string | number; payable_days: string | number; lop_days: string | number; overtime_hours: string | number;
  basic: string | number; hra: string | number; allowances: string | number; overtime_pay: string | number; gross: string | number;
  pf: string | number; professional_tax: string | number; tds: string | number; lop_deduction: string | number; total_deductions: string | number; net_pay: string | number;
}

export interface JobOpening {
  id: number; title: string; department_id: number | null; department?: string | null; location: string | null; positions: number; experience: string | null;
  description: string | null; status: 'open' | 'on_hold' | 'closed'; posted_on: string | null; pipeline?: Record<string, number>; candidates?: number;
}
export type CandidateStage = 'applied' | 'screening' | 'interview' | 'offer' | 'hired' | 'rejected';
export interface Candidate {
  id: number; job_opening_id: number; opening?: string; name: string; email: string | null; phone: string | null; source: string | null;
  experience_years: string | number | null; expected_ctc: string | number | null; stage: CandidateStage; rating: number | null; notes: string | null;
}

export interface PerformanceReview {
  id: number; employee_id: number; employee?: string; employee_code?: string; reviewer?: string | null; period: string; rating: string | number | null;
  goals: string | null; strengths: string | null; improvements: string | null; status: 'draft' | 'submitted' | 'acknowledged';
}

export type Presence = 'online' | 'idle' | 'offline';
export interface LiveStaff {
  employee_id: number; name: string; employee_code: string; phone: string | null; designation: string | null; department: string | null; is_field_staff: boolean;
  lat: number; lng: number; accuracy_m: number | null; speed_kmh: number | null; battery_pct: number | null; recorded_at: string; minutes_ago: number;
  presence: Presence; duty: 'on_duty' | 'checked_out' | 'not_checked_in'; checked_in_at: string | null;
  project_id: number | null; project: string | null; distance_from_site_m: number | null; inside_geofence: boolean | null;
}
export interface LiveResponse {
  data: LiveStaff[];
  summary: { tracked: number; online: number; idle: number; offline: number; on_duty: number; outside_geofence: number };
  sites: { id: number; name: string; project_code: string; site_latitude: string; site_longitude: string; geofence_radius_m: number }[];
}
export interface TrailResponse {
  data: { lat: string; lng: string; accuracy_m: number | null; speed_kmh: number | null; battery_pct: number | null; recorded_at: string }[];
  summary: { points: number; distance_km: number; first_seen: string | null; last_seen: string | null; check_in_at: string | null; check_out_at: string | null };
  employee: { id: number; name: string; employee_code: string } | null;
}
export interface SiteRow { id: number; project_code: string; name: string; status: string; site_address: string | null; site_latitude: string | null; site_longitude: string | null; geofence_radius_m: number }

export interface HrDashboard {
  headcount: number; total_employees: number; new_joiners_30d: number; exits_90d: number; attrition_pct: number; field_staff: number;
  today: { present: number; half_day: number; late: number; on_leave: number; not_marked: number };
  pending_leave: number;
  by_department: { name: string; value: number }[]; by_type: { name: string; value: number }[]; by_status: { name: string; value: number }[];
  attendance_trend: { date: string; present: number; late: number }[];
  probation_ending: { id: number; name: string; probation_end_date: string }[];
  payroll: { month: string; status: string; total_gross: string | number; total_net: string | number }[];
  recruitment: { open_positions: number; pipeline: { name: string; value: number }[] };
  tracking: { online: number; on_duty: number };
  birthdays: { name: string; in_days: number; date: string }[];
  anniversaries: { name: string; years: number; in_days: number; date: string }[];
}
