export interface PaginatedResponse<T> {
  data: T[];
  meta?: { current_page: number; last_page: number; total: number };
}

export type ChecklistCategory =
  | 'general' | 'scaffolding' | 'excavation' | 'electrical' | 'working_at_height'
  | 'fire' | 'ppe' | 'housekeeping' | 'machinery';

export interface SafetyChecklist {
  id: number;
  name: string;
  category: ChecklistCategory;
  items: string[];
  is_active: boolean;
}

export type AuditItemResult = 'pass' | 'fail' | 'na';

export interface AuditResultRow {
  item: string;
  result: AuditItemResult;
  remarks?: string;
}

export type AuditType = 'daily_checklist' | 'weekly_audit' | 'monthly_audit' | 'external_audit';

export interface SafetyAudit {
  id: number;
  project_id: number;
  safety_checklist_id: number | null;
  type: AuditType;
  audit_date: string;
  status: 'scheduled' | 'completed';
  score: number | null;
  results: AuditResultRow[] | null;
  remarks: string | null;
  checklist?: Pick<SafetyChecklist, 'id' | 'name' | 'category'> & { items?: string[] };
  auditor?: { id: number; name: string } | null;
  project?: { id: number; name: string };
}

export type IncidentType =
  | 'accident' | 'near_miss' | 'unsafe_act' | 'unsafe_condition' | 'property_damage' | 'environmental';
export type Severity = 'low' | 'medium' | 'high' | 'critical';
export type IncidentStatus = 'reported' | 'investigating' | 'action_pending' | 'closed';

export interface SafetyIncident {
  id: number;
  incident_no: string;
  project_id: number;
  type: IncidentType;
  severity: Severity;
  occurred_at: string;
  location: string | null;
  description: string;
  injured_count: number;
  lost_time: boolean;
  status: IncidentStatus;
  root_cause: string | null;
  corrective_action: string | null;
  action_due_date: string | null;
  closed_at: string | null;
  project?: { id: number; name: string };
  reporter?: { id: number; name: string } | null;
  investigator?: { id: number; name: string } | null;
}

export interface ReportIncidentPayload {
  project_id: number;
  type: IncidentType;
  severity: Severity;
  occurred_at: string;
  location?: string;
  description: string;
  injured_count?: number;
  lost_time?: boolean;
}

export interface PpeCheck {
  id: number;
  project_id: number;
  check_date: string;
  workers_checked: number;
  workers_compliant: number;
  missing_items: Record<string, number> | null;
  compliance_percent: number;
  remarks: string | null;
  checker?: { id: number; name: string } | null;
}

export type TrainingType =
  | 'induction' | 'toolbox_talk' | 'first_aid' | 'fire_safety' | 'working_at_height' | 'equipment' | 'other';

export interface SafetyTraining {
  id: number;
  project_id: number | null;
  title: string;
  type: TrainingType;
  training_date: string;
  trainer: string | null;
  duration_hours: number;
  attendees: { name: string; labourer_id?: number }[] | null;
  topics: string | null;
}

export interface SafetyCertification {
  id: number;
  holder_name: string;
  certificate_name: string;
  issuer: string | null;
  certificate_no: string | null;
  issue_date: string | null;
  expiry_date: string | null;
  status: 'valid' | 'expiring_soon' | 'expired';
}

export interface ComplianceReport {
  period: { from: string; to: string };
  audits: { completed: number; average_score: number };
  ppe: { checks: number; workers_checked: number; compliance_percent: number | null };
  incidents: {
    total: number;
    by_type: Partial<Record<IncidentType, number>>;
    by_severity: Partial<Record<Severity, number>>;
    open: number;
    injuries: number;
    lost_time_injuries: number;
  };
  days_without_lti: number | null;
  training: { sessions: number; man_hours: number };
  certifications: { expired: number; expiring_30_days: number };
}
