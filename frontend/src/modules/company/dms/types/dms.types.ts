export type DocStatus = 'draft' | 'in_review' | 'approved' | 'rejected' | 'superseded' | 'archived';
export type ContractStatus = 'draft' | 'active' | 'expired' | 'terminated' | 'completed';
export interface Paged<T> { data: T[]; meta: { current_page: number; last_page: number; per_page: number; total: number } }

export interface DmsMeta {
  projects: { id: number; name: string; project_code: string }[]; users: { id: number; name: string }[];
  clients: { id: number; name: string }[]; vendors: { id: number; name: string }[]; contractors: { id: number; name: string }[];
  categories: { value: string; label: string }[]; disciplines: string[];
}

export interface Folder { id: number; parent_id: number | null; project_id: number | null; name: string; kind: string; doc_count: number }

export interface DocRow {
  id: number; title: string; category: string; category_label: string; doc_number: string | null; revision: string | null; discipline: string | null; status: DocStatus; description: string | null;
  tags: string[]; file_name: string | null; mime_type: string | null; file_size: number | null; version: number; project_id: number | null; project: string | null; folder_id: number | null; folder: string | null;
  uploaded_by: number; uploader: string | null; uploaded_at: string; updated_at: string; expires_on: string | null; expires_in_days: number | null; is_confidential: boolean; download_count: number; is_link: boolean; can_preview: boolean;
}
export interface DocApproval {
  id: number; approver_id: number; approver: string | null; status: 'pending' | 'approved' | 'rejected' | 'cancelled'; due_date: string | null; message: string | null; remarks: string | null;
  signed_at: string | null; signature_type: 'drawn' | 'typed' | null; signed_name: string | null; has_signature: boolean; signed_version: number | null; requested_by: string | null; outdated: boolean; can_sign: boolean;
}
export interface DocDetail extends DocRow {
  versions: { id: number; version_no: number; revision: string | null; file_name: string | null; file_size: number | null; notes: string | null; changed_by: string | null; changed_at: string }[];
  approvals: DocApproval[]; contracts: { id: number; contract_number: string; title: string | null }[];
  activity: { action: string; details: string | null; at: string; user: string | null }[]; can_edit: boolean; is_current_file: boolean;
}
export interface ReviewRow {
  id: number; status: string; due_date: string | null; message: string | null; approver: string | null; requested_by_name: string | null; signed_at: string | null; remarks: string | null;
  document_id: number; title: string; doc_number: string | null; revision: string | null; version: number; category: string; overdue: boolean;
}

export interface ContractRow {
  id: number; contract_number: string; title: string; contract_type: string; party_type: string; party_id: number | null; party: string | null; party_name: string | null; project_id: number | null; project: string | null;
  status: ContractStatus; stored_status: ContractStatus; value: number | null; start_date: string | null; end_date: string | null; signed_on: string | null; renewal_date: string | null; notice_days: number;
  days_to_expiry: number | null; needs_notice: boolean; renewal_in_days: number | null; document_id: number | null;
}
export interface ContractDetail extends ContractRow {
  terms: string | null; document: { id: number; title: string; file_name: string | null; status: string; version: number } | null;
  activity: { action: string; details: string | null; at: string; user: string | null }[];
}
export interface ContractSummary {
  total: number; active: number; expired: number; draft: number; active_value: number; expiring_30: number; expiring_90: number; by_type: Record<string, number>; by_status: Record<string, number>;
}

export interface DmsDashboard {
  totals: { documents: number; storage_mb: number; drawings: number; in_review: number; awaiting_my_signature: number; expiring_docs: number; contracts_active: number; contracts_expiring: number };
  by_category: { category: string; label: string; count: number }[]; by_status: Record<string, number>;
  recent: DocRow[]; expiring: DocRow[]; activity: { action: string; details: string | null; at: string; user: string | null; title: string | null; document_id: number | null }[];
}
