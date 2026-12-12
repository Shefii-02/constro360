export type RequestStatus = 'pending' | 'escalated' | 'approved' | 'rejected' | 'cancelled';
export type RefType = 'po' | 'expense' | 'pr' | 'material_request' | 'running_bill' | 'proposal' | 'warehouse_transfer';

export interface ApprovalRow {
  id: number; type: RefType; type_label: string; reference_id: number; title: string; amount: number | null; project: string | null;
  requester: string | null; requester_id: number; status: RequestStatus; current_level: number; levels_count: number; level_name: string | null;
  due_at: string | null; overdue: boolean; escalated: boolean; waiting: string | null; created_at: string; completed_at: string | null; can_act: boolean;
}

export interface ApprovalDetail extends ApprovalRow {
  reason: string | null;
  workflow: { id: number; name: string } | null;
  levels: { sequence: number; name: string; approver: string; approver_type: string; sla_hours: number; state: 'approved' | 'rejected' | 'current' | 'skipped' | 'upcoming'; acted_by: string | null; acted_at: string | null; remarks: string | null; eligible: string[] | null }[];
  timeline: { action: string; actor: string | null; remarks: string | null; at: string; channel: string; system: boolean }[];
  entity: { lines: [string, string][]; link: string } | null;
  can_cancel: boolean; can_remind: boolean;
}

export interface ApprovalDashboard {
  waiting_for_me: number; waiting_overdue: number; my_open_requests: number; all_open: number | null; all_overdue: number | null; escalated: number;
  approved_30d: number; rejected_30d: number; avg_turnaround_hours: number | null; by_type: { type: string; label: string; count: number }[];
}

export interface WorkflowLevel {
  id?: number; sequence?: number; name: string | null; approver_type: 'role' | 'user' | 'manager'; approver_role_id: number | null; approver_user_id: number | null;
  escalate_to_role_id: number | null; escalation_hours: number; reminder_hours: number; approver_label?: string; escalate_label?: string | null;
}
export interface Workflow {
  id: number; name: string; description: string | null; reference_type: RefType; type_label: string; min_amount: string | null; max_amount: string | null;
  project_id: number | null; department_id: number | null; project: string | null; department: string | null; priority: number; is_active: boolean | 0 | 1;
  open_requests: number; levels: WorkflowLevel[];
}
export interface WorkflowPayload {
  name: string; description?: string | null; reference_type: RefType; min_amount?: number | null; max_amount?: number | null; project_id?: number | null; department_id?: number | null;
  priority?: number; is_active?: boolean; levels: Omit<WorkflowLevel, 'id' | 'sequence' | 'approver_label' | 'escalate_label'>[];
}

export interface ApprovalMeta {
  types: { id: RefType; label: string }[]; roles: { id: number; name: string }[]; users: { id: number; name: string; email: string }[];
  projects: { id: number; name: string; project_code: string }[]; departments: { id: number; name: string }[];
}
export interface Candidate { id: number; title: string; amount: number | null; project: string | null }
export interface ResolvedWorkflow { id: number; name: string; levels: { sequence: number; name: string | null; sla_hours: number; approver: string; escalates_to: string | null }[] }
export interface Delegation { id: number; user_id: number; delegate_user_id: number; user: string | null; delegate: string | null; from_date: string; to_date: string; reason: string | null; active: boolean | 0 | 1; current: boolean }
