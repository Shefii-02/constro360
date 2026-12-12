import { executiveBiApi } from '../executive-bi/api/executiveBiApi';

export interface SiteEngineerDash {
  user: { id: number; name: string }; scoped: boolean;
  projects: { id: number; project_code: string; name: string; status: string; site_address: string | null; site_latitude: string | null; site_longitude: string | null; geofence_radius_m: number }[];
  project: { id: number; project_code: string; name: string; status: string } | null;
  attendance: { linked: boolean; check_in_at: string | null; check_out_at: string | null; is_late: boolean; in_geofence: boolean | 0 | 1 | null };
  kpis: { my_open_tasks: number; my_overdue_tasks: number; open_issues: number; dpr_submitted_today: boolean; labour_present_today: number; pending_material_requests: number; low_stock_items: number; progress_pct: number | null; open_incidents: number } | null;
  my_tasks?: { id: number; title: string; due_date: string | null; status: string; overdue: boolean }[];
  issues?: { id: number; title: string; severity: string; status: string }[];
  recent_dprs?: { id: number; report_date: string; labour_count: number | null; status: string; progress_summary: string | null }[];
  material_requests?: { id: number; name: string; unit: string; quantity: string; status: string; required_by_date: string | null }[];
  low_stock?: { name: string; unit: string; quantity_on_hand: string; reorder_level: string }[];
  milestones?: { id: number; name: string; target_date: string | null; status: string; overdue: boolean }[];
  labour_trend?: { date: string; present: number }[];
  equipment_today?: { name: string; code: string; operator_name: string | null; start_meter: string | null; end_meter: string | null }[];
}

export interface PmProject { id: number; project_code: string; name: string; status: string; end_date: string | null; budget: number; spent: number; delay_days: number; open_issues: number; overdue_tasks: number; progress_pct: number | null; staff_on_site: number; dpr_today: boolean; health: 'good' | 'warning' | 'critical' }
export interface PmDash {
  user: { id: number; name: string }; is_admin: boolean;
  projects: { id: number; project_code: string; name: string }[];
  kpis: { projects: number; staff_on_site: number; delay_days: number; open_issues: number; overdue_tasks: number; budget: number; spent: number; pending_approvals: number; dprs_missing_today: number; open_incidents: number; open_ncrs: number };
  portfolio: PmProject[];
  approvals: {
    expenses: { id: number; project: string | null; category: string; amount: string; description: string | null; expense_date: string }[];
    material_requests: { id: number; project: string | null; name: string; unit: string; quantity: string }[];
    requisitions: number;
    running_bills: { id: number; project: string | null; contractor: string; bill_number: string; amount_claimed: string }[];
    leave: { id: number; employee: string; leave_type: string; from_date: string; to_date: string; days: string }[];
  };
  team_today: { id: number; name: string; project: string | null; check_in_at: string | null; check_out_at: string | null; is_late: boolean; check_in_in_geofence: boolean | 0 | 1 | null }[];
  dpr_week: { date: string; submitted: number }[];
  milestones: { id: number; project: string | null; name: string; target_date: string | null; status: string; overdue: boolean }[];
  delay_reasons: { reason: string; days: string | number }[];
  spend_by_category: { category: string; total: string | number }[];
  issues_by_severity: Record<string, number>;
  overdue_by_assignee: { name: string; value: number }[];
}

const api = executiveBiApi.injectEndpoints({
  endpoints: (b) => ({
    getSiteEngineerDash: b.query<{ data: SiteEngineerDash }, { project_id?: number } | void>({
      query: (p) => ({ url: '/dashboard/site-engineer', params: p ?? {} }),
    }),
    getProjectManagerDash: b.query<{ data: PmDash }, { project_id?: number } | void>({
      query: (p) => ({ url: '/dashboard/project-manager', params: p ?? {} }),
    }),
  }),
});

export const { useGetSiteEngineerDashQuery, useGetProjectManagerDashQuery } = api;
