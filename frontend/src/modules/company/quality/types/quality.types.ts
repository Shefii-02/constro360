export type InspectionType = 'material' | 'work' | 'site_audit';
export type InspectionResult = 'pass' | 'conditional' | 'fail';
export type Severity = 'minor' | 'major' | 'critical';
export type NcrStatus = 'open' | 'in_progress' | 'pending_verification' | 'closed';
export type NcrCategory = 'workmanship' | 'material' | 'design' | 'documentation' | 'safety' | 'other';

export interface Paged<T> { data: T[]; meta: { current_page: number; last_page: number; per_page: number; total: number } }

export interface QualityMeta {
  projects: { id: number; name: string; project_code: string }[]; users: { id: number; name: string }[]; checklists: { id: number; name: string; type: InspectionType }[];
}

export interface InspectionRow {
  id: number; project_id: number; project: string | null; type: InspectionType; title: string | null; checklist: string | null; location: string | null; inspection_date: string;
  inspector: string | null; status: 'scheduled' | 'in_progress' | 'completed'; result: InspectionResult | null; score: string | number | null; ncr_count: number; overdue: boolean;
}
export interface InspectionItem { id: number; item_text: string; result: 'pass' | 'fail' | 'na'; remarks: string | null; is_mandatory: boolean | 0 | 1; is_critical: boolean | 0 | 1; sequence: number }
export interface InspectionDetail extends InspectionRow {
  remarks: string | null; completed_at: string | null; items: InspectionItem[]; ncrs: { id: number; ncr_no: string; title: string; severity: Severity; status: NcrStatus }[];
  activity: { action: string; remarks: string | null; at: string; user: string | null }[];
}

export interface NcrRow {
  id: number; ncr_no: string | null; title: string | null; description: string; project_id: number; project: string | null; severity: Severity; status: NcrStatus; category: NcrCategory;
  location: string | null; assignee: string | null; assigned_to: number | null; due_date: string | null; created_at: string; closed_at: string | null; age_days: number; overdue: boolean; actions_total: number; actions_done: number;
}
export interface NcrAction {
  id: number; action_description: string; type: 'corrective' | 'preventive'; status: 'pending' | 'in_progress' | 'completed'; assignee: string | null; assigned_to: number | null;
  due_date: string | null; overdue: boolean; completed_at: string | null; completion_remarks: string | null;
}
export interface NcrDetail extends NcrRow {
  root_cause: string | null; preventive_action: string | null; closure_remarks: string | null; raised_by_name: string | null; closed_by_name: string | null;
  inspection: { id: number; title: string | null; inspection_date: string; result: InspectionResult | null; score: string | number | null } | null;
  actions: NcrAction[]; activity: { action: string; remarks: string | null; at: string; user: string | null }[];
}

export interface TemplateItem { id?: number; text: string; is_mandatory: boolean | 0 | 1; is_critical: boolean | 0 | 1 }
export interface Template {
  id: number; name: string; type: InspectionType; category: string | null; description: string | null; is_active: boolean | 0 | 1; version: number; item_count: number; used_count: number;
  items?: TemplateItem[] | null;
}

export interface QualityDashboard {
  filters: { project_id: number | null; months: number };
  kpis: { inspections: number; scheduled: number; overdue_inspections: number; pass_rate: number | null; avg_score: number | null; open_ncrs: number; critical_open: number; overdue_ncrs: number; pending_verification: number; avg_days_to_close: number | null; overdue_actions: number };
  result_split: { pass: number; conditional: number; fail: number };
  ncr_by_severity: Record<string, number>; ncr_by_status: Record<string, number>; ncr_by_category: Record<string, number>;
  ncr_aging: { d0_7: number; d8_14: number; d15_30: number; d30_plus: number };
  trend: { month: string; passed: number; conditional: number; failed: number; ncr_raised: number; ncr_closed: number }[];
  by_project: { id: number; name: string; code: string; inspections: number; pass_rate: number | null; avg_score: number | null; open_ncrs: number; critical_open: number }[];
  top_failing_items: { item_text: string; c: number }[];
  recent_ncrs: { id: number; ncr_no: string; title: string; severity: Severity; status: NcrStatus; due_date: string | null }[];
}

export interface QualityReport {
  from: string; to: string;
  by_checklist: { name: string; type: string; total: number; passed: number; conditional: number; failed: number; avg_score: number | null }[];
  ncrs: { ncr_no: string; title: string; project: string; severity: Severity; category: string; status: NcrStatus; created_at: string; closed_at: string | null; due_date: string | null }[];
  totals: { inspections: number; passed: number; conditional: number; failed: number; ncrs: number; ncrs_closed: number };
}
