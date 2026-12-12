export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'boq_estimate' | 'negotiation' | 'proposal_sent' | 'won' | 'lost';
export type InquiryType = 'residential' | 'commercial' | 'industrial' | 'renovation' | 'other';

export interface LeadSource {
  id: number;
  name: string;
  is_active?: boolean;
  leads_count?: number;
}

export type CampaignChannel = 'social' | 'referral' | 'cold_call' | 'website' | 'exhibition' | 'other';

export interface Campaign {
  id: number;
  name: string;
  channel?: CampaignChannel;
  start_date?: string;
  end_date?: string | null;
  budget?: number | string | null;
  status: string;
  leads_count?: number;
}

export interface AssignedUser {
  id: number;
  name: string;
}

/** Who a lead is assigned to. `id` is null for an employee without a login. */
export interface LeadAssignee {
  id: number | null;
  name: string;
  key: string; // 'u:<user id>' | 'e:<employee id>'
}

export interface StaffOption {
  key: string;
  id: number | null;
  name: string;
  email?: string | null;
  employee_code?: string;
}

export interface Lead {
  id: number;
  lead_code: string;
  name: string;
  phone: string;
  email: string | null;
  inquiry_type: InquiryType;
  status: LeadStatus;
  estimated_value: number | null;
  notes: string | null;
  // These two are OMITTED from the API response entirely when the
  // matching feature is off — always optional on the frontend type.
  source?: LeadSource | null;
  campaign?: Campaign | null;
  lost_reason?: string | null;
  assigned_to: LeadAssignee | null;
  activities_count?: number;
  created_at: string;
  updated_at: string;
  is_existing_client?: boolean;
  // Set once the lead converts to a project — optional since the
  // conversion feature may not be enabled for every account.
  converted_project_id?: number | null;
}

export interface CreateLeadPayload {
  name: string;
  phone: string;
  email?: string;
  source_id?: number;
  campaign_id?: number;
  inquiry_type: InquiryType;
  estimated_value?: number;
  assigned_to?: number | null;
  assigned_employee_id?: number | null;
  notes?: string;
}

export type UpdateLeadPayload = CreateLeadPayload;

export interface CreateCampaignPayload {
  name: string;
  channel: CampaignChannel;
  start_date: string;
  end_date?: string | null;
  budget?: number | null;
  status?: 'planned' | 'active' | 'completed';
}

export type UpdateCampaignPayload = Required<Pick<CreateCampaignPayload, 'name' | 'channel' | 'start_date'>> &
  Pick<CreateCampaignPayload, 'end_date' | 'budget'> & {
    status: 'planned' | 'active' | 'completed';
  };

export interface CreateLeadSourcePayload {
  name: string;
}

export interface UpdateLeadSourcePayload {
  name: string;
  is_active: boolean;
}

export interface UpdateLeadStatusPayload {
  status: LeadStatus;
  lost_reason?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}




export type LeadTab =
  | 'all'
  | 'unassigned'
  | 'assigned'
  | 'converted'
  | 'closed'
  | 'processing'
  | 'existing_clients';



export interface LeadFilters {
  status?: LeadStatus;
  // ASSUMPTION: CSV of statuses for the "Processing" tab, e.g. "contacted,qualified,proposal_sent".
  status_in?: string;
  assigned_to?: number;
  source_id?: number;
  campaign_id?: number;
  search?: string;
  // ASSUMPTION: distinct from assigned_to (specific staff) — drives the Unassigned/Assigned tabs.
  assignment?: 'assigned' | 'unassigned';
  existing_client?: boolean;
  page?: number;
  per_page?: number;
}

export interface LookupFilters {
  search?: string;
  status?: string;
  is_active?: boolean;
  page?: number;
  per_page?: number;
}

export interface LookupDetails<T> {
  item: T;
  leads: PaginatedResponse<Lead>;
}


export interface ImportLeadFailure {
  row: number;
  reason: string;
  // ASSUMPTION: raw cell values for the failed row, keyed by column — confirm shape with backend.
  data?: Record<string, string>;
}

export interface ImportLeadsResponse {
  imported: number;
  failed: number;
  skipped: number;
  leads: Lead[];
  errors: ImportLeadFailure[];
  skipped_rows: { row: number; phone: string; existing_lead_code: string }[];
  unassigned_warnings: { row: number; name: string }[];
  created_sources: string[];
  created_campaigns: string[];
}

// Widened to the union of the original schema's values ('reminder') plus
// the richer activity-log spec — existing rows using the old values stay valid.
export type ActivityType = 'call' | 'whatsapp' | 'email' | 'meeting' | 'site_visit' | 'note' | 'followup' | 'reminder';
export type ActivityOutcome =
  | 'connected'
  | 'no_answer'
  | 'rescheduled'
  | 'completed'
  | 'interested'
  | 'not_interested'
  | 'follow_up_required';
export type ActivityPriority = 'low' | 'medium' | 'high';

export interface LeadActivity {
  id: number;
  lead_id: number;
  type: ActivityType;
  subject: string | null;
  description: string | null;
  /** When the activity happened/is scheduled for — the single date field the UI uses now. */
  activity_at: string | null;
  next_follow_up_at: string | null;
  outcome: ActivityOutcome | null;
  assigned_to: AssignedUser | null;
  priority: ActivityPriority;
  attachment_path: string | null;
  created_by: number | null;
  created_at: string;
  updated_at: string;
  // Superseded by activity_at/description above but kept optional so
  // existing rows/read paths don't break.
  scheduled_at?: string | null;
  completed_at?: string | null;
  location?: string | null;
  attendees?: string | null;
  notes?: string | null;
}

export interface CreateLeadActivityPayload {
  type: ActivityType;
  subject?: string | null;
  description?: string | null;
  activity_at?: string | null;
  next_follow_up_at?: string | null;
  outcome?: ActivityOutcome | null;
  assigned_to?: number | null;
  priority?: ActivityPriority;
  /** Presence of a File here is what triggers the multipart request path in leadApi. */
  attachment?: File | null;
}

export type UpdateLeadActivityPayload = Partial<CreateLeadActivityPayload>;

export type OpportunityStatus = 'open' | 'won' | 'lost';

export interface Opportunity {
  id: number;
  client_id: number | null;
  lead_id: number | null;
  opportunity_number: string;
  title: string;
  project_type: string | null;
  location: string | null;
  estimated_area: number | null;
  estimated_value: number | null;
  expected_start_date: string | null;
  status: OpportunityStatus;
  stage: string | null;
  probability: number | null;
  assigned_to: AssignedUser | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateOpportunityPayload {
  // Optional — an opportunity can be created straight from a Lead, which
  // has no client_id of its own until it's separately converted to a
  // client. At least one of client_id/lead_id is required server-side.
  client_id?: number | null;
  lead_id?: number | null;
  title: string;
  project_type?: string | null;
  location?: string | null;
  estimated_area?: number | null;
  estimated_value?: number | null;
  expected_start_date?: string | null;
  stage?: string | null;
  probability?: number | null;
  assigned_to?: number | null;
  notes?: string | null;
}

export type UpdateOpportunityPayload = Partial<CreateOpportunityPayload> & { status?: OpportunityStatus };

// Minimal placeholder types for the existing BOQ/Estimate module — I don't
// have that module's real types, so this covers only what the Lead details
// page's list views need. Swap for the real types if a boq.types.ts already
// exists elsewhere in the app.
export interface BoqSummary {
  id: number;
  boq_number: string;
  status: string;
  total_amount?: number | null;
  created_at: string;
}

export type EstimateStatus = 'draft' | 'approved' | 'confirmed' | 'cancelled' | 'supersede';

export interface EstimateSummary {
  id: number;
  boq_id: number;
  estimate_number: string;
  version: number;
  status: EstimateStatus;
  selling_price: number | null;
  total_cost: number | null;
  created_at: string;
}