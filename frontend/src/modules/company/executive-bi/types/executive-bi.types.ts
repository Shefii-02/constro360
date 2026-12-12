export interface CeoSummary {
  total_invoiced: number;
  total_collected: number;
  total_approved_expenses: number;
  gross_profitability: number;
  active_projects: number;
  projects_by_status: Record<string, number>;
}

export interface CfoSummary {
  total_receivables: number;
  overdue_invoices_count: number;
  open_purchase_order_value: number;
}

export interface OperationsSummary {
  active_project_count: number;
  total_delay_days_this_month: number;
  projects_with_open_delays: number;
}

export type AlertSeverity = 'info' | 'warning' | 'critical';

export interface AiAlert {
  id: number;
  project_id: number | null;
  alert_type: string;
  severity: AlertSeverity;
  message: string;
  generated_at: string;
  resolved: boolean;
}

export interface ExecKpis {
  invoiced: number; collected: number; expenses: number; net_cash: number;
  gross_margin_pct: number | null; collection_rate_pct: number | null;
  receivables: number; overdue_invoices: number; overdue_amount: number;
  budget: number; budget_utilisation_pct: number | null;
  open_po_value: number; open_po_count: number;
  active_projects: number; total_projects: number; clients: number; vendors: number;
  labour_headcount: number; equipment_assets: number; pending_expense_approvals: number;
}

export interface ExecProject {
  id: number; code: string; name: string; status: string; end_date: string | null;
  budget: number; spent: number; invoiced: number; collected: number;
  progress_pct: number | null; delay_days: number; open_issues: number; health: 'good' | 'warning' | 'critical';
}

export interface ExecutiveOverview {
  generated_at: string;
  filters: { project_id: number | null; months: number };
  kpis: ExecKpis;
  trend: { month: string; invoiced: number; collected: number; expenses: number; net: number }[];
  projects_by_status: Record<string, number>;
  projects: ExecProject[];
  expense_by_category: { category: string; total: string | number }[];
  receivables_aging: { current: number; d1_30: number; d31_60: number; d61_90: number; d90_plus: number };
  top_receivables: { id: number; invoice_number: string; client: string; due_date: string | null; status: string; amount: number; balance: number }[];
  pipeline: {
    leads_by_status: { status: string; count: number; value: number }[];
    opportunities_by_stage: { stage: string; count: number; value: number }[];
    open_pipeline_value: number; win_rate_pct: number | null;
    lost_reasons: { reason: string; c: number }[];
  };
  procurement: {
    monthly_spend: { month: string; spend: number; orders: number }[];
    by_status: { status: string; c: number; v: string | number }[];
    top_vendors: { name: string; spend: string | number; orders: number }[];
    pending_material_requests: number;
  };
  operations: {
    delay_days_total: number;
    delays_by_project: { project: string; days: number }[];
    delay_reasons: { reason: string; days: string | number }[];
    tasks_by_status: Record<string, number>;
    overdue_tasks: number;
    milestones: { id: number; project: string; name: string; target_date: string | null; status: string; overdue: boolean }[];
    milestones_by_status: Record<string, number>;
    issues_by_severity: Record<string, number>;
    attendance_14d: { date: string; present: number; half_day: number; absent: number }[];
    equipment_by_status: Record<string, number>;
  };
  risk: {
    alerts_by_severity: Record<string, number>;
    alerts: { id: number; project: string | null; alert_type: string; severity: string; message: string; generated_at: string }[];
    incidents_by_severity: Record<string, number>;
    open_incidents: number; lost_time_incidents: number; incidents_30d: number;
    ncr_by_status: Record<string, number>;
    recent_incidents: { id: number; incident_no: string; project: string | null; type: string; severity: string; occurred_at: string; status: string }[];
  };
}

export interface HomeDashboard {
  user: { id: number; name: string };
  unread_notifications: number;
  alerts?: { id: number; project: string | null; severity: string; alert_type: string; message: string; generated_at: string }[];
  sections: {
    projects?: {
      active: number; planning: number; by_status: Record<string, number>; open_issues: number;
      my_tasks: { id: number; title: string; project: string | null; due_date: string | null; status: string; overdue: boolean }[];
      milestones: { id: number; name: string; project: string | null; target_date: string | null; status: string; overdue: boolean }[];
      recent_dpr: { id: number; project: string | null; report_date: string; labour_count: number | null; status: string; progress_summary: string | null }[];
    };
    crm?: { leads_by_status: Record<string, number>; new_this_week: number; open_pipeline_value: number; my_leads: number };
    finance?: {
      collected_this_month: number; spent_this_month: number; overdue_invoices: number; pending_expenses: number;
      recent_invoices: { id: number; invoice_number: string; amount: string | number; status: string; due_date: string | null }[];
    };
    procurement?: { pending_requests: number; requisitions_awaiting: number; open_pos: number; open_po_value: number };
    safety?: { open_incidents: number; incidents_30d: number };
    quality?: { open_ncrs: number };
    labour?: { headcount: number; present_today: number };
    equipment?: { by_status: Record<string, number> };
  };
}
