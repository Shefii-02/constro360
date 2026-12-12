export type ProposalStatus = 'draft' | 'sent' | 'approved' | 'rejected';

export interface ProposalRevision {
  id: number;
  version_no: number;
  changes_summary: string | null;
  file_url: string | null;
}

export interface ProposalApproval {
  id: number;
  approver_type: 'internal_user' | 'client_contact';
  status: 'pending' | 'approved' | 'rejected';
  approved_at: string | null;
}

export interface Proposal {
  id: number;
  proposal_code: string;
  version: number;
  status: ProposalStatus;
  lead_id: number;
  boq_id: number | null;
  scope_of_work: string | null;
  commercial_summary: Record<string, unknown> | null;
  revisions?: ProposalRevision[];
  approvals?: ProposalApproval[];
  created_at: string;
}

export interface CreateProposalPayload {
  lead_id: number;
  boq_id?: number;
  scope_of_work?: string;
  commercial_summary?: Record<string, unknown>;
}

export interface RecordApprovalPayload {
  approver_type: 'internal_user' | 'client_contact';
  approver_id?: number;
  status: 'approved' | 'rejected';
  signature_url?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}
