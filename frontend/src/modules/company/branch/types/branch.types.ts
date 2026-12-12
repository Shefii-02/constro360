export type BranchType = 'head_office' | 'regional' | 'branch' | 'site_office';
export interface Branch {
  id: number; code: string; name: string; type: BranchType; parent_id: number | null; region: string | null; address: string | null; city: string | null; state: string | null; gstin: string | null;
  phone: string | null; email: string | null; head_user_id: number | null; head_name?: string | null; is_head_office: boolean | 0 | 1; status: 'active' | 'inactive';
  annual_revenue_target: string | null; annual_profit_target: string | null; projects: number; employees: number; users: number; children: number;
}
export interface Metrics {
  invoiced: number; collected: number; expenses: number; receivables: number; active_projects: number; total_projects: number; budget: number; delay_days: number; open_ncrs: number; open_incidents: number;
  overdue_tasks: number; headcount: number; leads: number; leads_won: number; leads_lost: number; pipeline: number; warehouses: number; equipment: number;
  profit: number; cash_profit: number; margin_pct: number | null; collection_pct: number | null; budget_used_pct: number | null; win_rate_pct: number | null; revenue_per_head: number | null;
}
export interface BranchRow extends Metrics { id: number; code: string; name: string; type: string; region: string | null; parent_id: number | null; status: string; revenue_target_period: number | null; target_achievement_pct: number | null }
export interface GroupDashboard {
  from: string; to: string; branches: BranchRow[]; totals: Metrics; regions: ({ region: string; branches: number } & Metrics)[];
  ranking: { revenue: { name: string; value: number }[]; profit: { name: string; value: number }[]; margin: { name: string; value: number }[] };
}
export interface MonthPoint { month: string; revenue: number; expenses: number; profit: number; collected: number }
export interface Trend { months: number; group: MonthPoint[]; branches: { id: number; name: string; monthly: MonthPoint[] }[] }
export interface Pnl {
  from: string; to: string; categories: string[];
  rows: { id: number; code: string; name: string; revenue: number; collected: number; expenses: number; profit: number; margin_pct: number | null; categories: Record<string, number> }[];
  totals: { revenue: number; collected: number; expenses: number; profit: number; margin_pct: number | null; categories: Record<string, number> };
}
export interface Profitability { from: string; to: string; projects: { id: number; code: string; name: string; status: string; branch: string; revenue: number; expenses: number; profit: number; margin_pct: number | null }[] }
export interface BranchDetail extends Omit<Branch, 'projects' | 'users' | 'children'> {
  parent: string | null; children: { id: number; code: string; name: string; type: string }[]; users: { id: number; name: string; email: string; is_default: boolean | 0 | 1 }[];
  projects: { id: number; project_code: string; name: string; status: string; invoiced: number; expenses: number; profit: number; margin_pct: number | null }[];
  ytd: Metrics; ytd_with_children: Metrics; target_progress: { revenue: number | null; profit: number | null }; monthly: MonthPoint[];
  expense_by_category: { category: string; total: string | number }[]; employees_by_department: { name: string; value: number }[];
}
export interface Assignable { id: number; label: string; branch_id: number | null; branch: string | null }
export type Entity = 'project' | 'employee' | 'lead' | 'warehouse' | 'equipment';
