export type ProjectStatus = 'planning' | 'active' | 'on_hold' | 'completed' | 'cancelled';
export type TaskStatus = 'open' | 'in_progress' | 'completed' | 'cancelled';
export type IssueSeverity = 'low' | 'medium' | 'high' | 'critical';
export type IssueStatus = 'open' | 'in_progress' | 'resolved' | 'closed';

export interface ProjectTeamMember {
  user_id: number;
  name: string;
  role_in_project: string | null;
}

export interface Project {
  id: number;
  project_code: string;
  name: string;
  site_address: string | null;
  start_date: string | null;
  end_date: string | null;
  status: ProjectStatus;
  contract_value?: number | null;
  budget_amount?: number | null;
  client?: { id: number; name: string };
  project_manager?: { id: number; name: string } | null;
  team?: ProjectTeamMember[];
  budget?: { id: number; total_budget: number } | null;
  milestones?: unknown[];
  tasks_count?: number;
  issues_count?: number;
  created_at: string;
}

export interface CreateProjectPayload {
  client_id: number;
  proposal_id?: number;
  name: string;
  site_address?: string;
  start_date?: string;
  end_date?: string;
  budget_id?: number;
  project_manager_id?: number;
  status?: ProjectStatus;
  contract_value?: number;
  budget?: number;
}

export type UpdateProjectPayload = Partial<Omit<CreateProjectPayload, 'client_id' | 'proposal_id' | 'status'>>;

export interface Task {
  id: number;
  project_id: number;
  title: string;
  description: string | null;
  due_date: string | null;
  status: TaskStatus;
  assigned_to?: { id: number; name: string } | null;
}

export interface CreateTaskPayload {
  project_id: number;
  assigned_to?: number;
  title: string;
  description?: string;
  due_date?: string;
}

export interface Issue {
  id: number;
  project_id: number;
  title: string;
  description: string | null;
  severity: IssueSeverity;
  status: IssueStatus;
}

export interface CreateIssuePayload {
  project_id: number;
  title: string;
  description?: string;
  severity: IssueSeverity;
  assigned_to?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}

export type ActivityStatus = 'not_started' | 'in_progress' | 'completed' | 'delayed';

export interface Activity {
  id: number;
  wbs_item_id: number;
  name: string;
  planned_start: string | null;
  planned_end: string | null;
  actual_start: string | null;
  actual_end: string | null;
  status: ActivityStatus;
  dependency_id: number | null;
}

export interface WbsItem {
  id: number;
  project_id: number;
  parent_id: number | null;
  name: string;
  sequence: number | null;
  activities: Activity[];
}

export interface Milestone {
  id: number;
  project_id: number;
  name: string;
  target_date: string;
  actual_date: string | null;
  status: string;
}

export interface Schedule {
  wbs_items: WbsItem[];
  milestones: Milestone[];
}

export type SnagStatus = 'open' | 'in_progress' | 'fixed' | 'closed';
export type SnagPriority = 'low' | 'medium' | 'high' | 'critical';

export const SNAG_CATEGORIES = ['civil', 'finishing', 'electrical', 'plumbing', 'mep', 'carpentry', 'painting', 'external', 'safety', 'other'] as const;

export interface SnagPhoto {
  id: number;
  phase: 'raised' | 'fixed' | null;
  caption: string | null;
  latitude: number | null;
  longitude: number | null;
  captured_at: string | null;
  url: string;
}

export interface SnagEvent {
  id: number;
  action: 'raised' | 'status' | 'assigned' | 'comment';
  from_status: string | null;
  to_status: string | null;
  note: string | null;
  user: string | null;
  created_at: string;
}

export interface Snag {
  id: number;
  project_id: number;
  code: string;
  title: string;
  description: string | null;
  location: string | null;
  category: string;
  priority: SnagPriority;
  status: SnagStatus;
  due_date: string | null;
  is_overdue: boolean;
  assignee: { id: number; name: string } | null;
  raised_by: { id: number; name: string } | null;
  fixed_at: string | null;
  closed_at: string | null;
  created_at: string;
  media_count: number | null;
  events?: SnagEvent[];
  media?: SnagPhoto[];
}

export interface SnagSummary {
  open: number;
  in_progress: number;
  fixed: number;
  closed: number;
  overdue: number;
  critical_open: number;
}

export interface SnagList extends PaginatedResponse<Snag> {
  summary: SnagSummary;
}

export interface HandoverItem {
  id: number;
  section: string;
  title: string;
  is_done: boolean;
  done_at: string | null;
  remarks: string | null;
}

export interface HandoverSummary {
  id: number;
  project_id: number;
  name: string;
  status: 'in_progress' | 'signed_off';
  items_count: number;
  done_count: number;
  signed_off_by_name: string | null;
  signed_off_at: string | null;
  created_at: string;
}

export interface HandoverDetail extends HandoverSummary {
  remarks: string | null;
  open_snags: number;
  items: HandoverItem[];
}

export type CalendarEventType = 'task' | 'activity' | 'milestone' | 'snag' | 'inspection' | 'ncr';

export interface CalendarEvent {
  type: CalendarEventType;
  id: number;
  title: string;
  status: string | null;
  note?: string | null;
  kind?: 'starts' | 'ends' | 'start_end' | 'running';
  overdue?: boolean;
}

export interface CalendarDay {
  events: CalendarEvent[];
  dpr: {
    id: number; weather: string | null; temperature_c: number | null; labour_count: number;
    materials_count: number; hindrances_count: number; hours_lost: number; media_count: number;
  } | null;
  attendance: { present: number; half_day: number; absent: number } | null;
  stock: { receipts: number; consumption: number } | null;
}

export interface ProjectCalendar {
  from: string;
  to: string;
  today: string;
  days: Record<string, CalendarDay>;
}
