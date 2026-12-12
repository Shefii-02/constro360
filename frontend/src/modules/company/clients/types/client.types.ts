export type ClientStatus = 'active' | 'inactive' | 'blacklisted';
export type ClientType = 'individual' | 'corporate';
export type ContactStatus = 'active' | 'inactive';
export type PreferredContactMethod = 'phone' | 'email' | 'whatsapp';

export interface ClientContact {
  id: number;
  client_id?: number;
  name: string;
  designation?: string | null;
  department?: string | null;
  phone?: string | null;
  alternate_phone?: string | null;
  whatsapp_number?: string | null;
  preferred_contact_method?: PreferredContactMethod | null;
  email?: string | null;
  notes?: string | null;
  is_primary: boolean;
  status?: ContactStatus;
}

export interface Client {
  id: number;
  client_code?: string | null;
  name: string;
  type: ClientType;
  client_type?: string | null;
  company_name?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  gstin?: string | null;
  pan?: string | null;
  tax_type?: string | null;
  tax_number?: string | null;
  industry?: string | null;
  source?: string | null;
  notes?: string | null;
  billing_address: string;
  status: ClientStatus;
  contacts?: ClientContact[];
  projects_count?: number;
  outstanding?: number;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}

export interface ClientListParams {
  search?: string;
  status?: ClientStatus;
  type?: ClientType;
  page?: number;
  per_page?: number;
}

export type ClientListResponse = PaginatedResponse<Client>;

export interface CreateClientPayload {
  name: string;
  type: ClientType;
  company_name?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  gstin?: string | null;
  pan?: string | null;
  tax_type?: string | null;
  tax_number?: string | null;
  industry?: string | null;
  source?: string | null;
  notes?: string | null;
  billing_address: string;
  status?: ClientStatus;
}

export type UpdateClientPayload = CreateClientPayload;

export interface CreateClientContactPayload {
  name: string;
  designation?: string | null;
  department?: string | null;
  phone?: string | null;
  alternate_phone?: string | null;
  whatsapp_number?: string | null;
  preferred_contact_method?: PreferredContactMethod | null;
  email?: string | null;
  notes?: string | null;
  is_primary?: boolean;
  status?: ContactStatus;
}

export type UpdateClientContactPayload = CreateClientContactPayload;

export type AddressType = 'billing' | 'shipping' | 'registered' | 'site' | 'other';

export interface ClientAddress {
  id: number;
  type: AddressType;
  label?: string | null;
  line1: string;
  line2?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  country?: string | null;
  gstin?: string | null;
  is_primary: boolean;
}
export type ClientAddressPayload = Omit<ClientAddress, 'id'>;

export interface ClientDocument {
  id: number;
  doc_type: string;
  name: string | null;
  file_name: string | null;
  mime_type: string | null;
  file_size: number | null;
  description: string | null;
  uploaded_by: string | null;
  created_at: string | null;
}

export type CommChannel = 'call' | 'email' | 'whatsapp' | 'sms' | 'meeting' | 'site_visit' | 'other';
export interface ClientCommunication {
  id: number;
  channel: CommChannel;
  direction: 'inbound' | 'outbound';
  summary: string;
  duration_seconds: number | null;
  logged_by: string | null;
  logged_at: string | null;
}
export interface CommunicationPayload {
  channel: CommChannel;
  direction: 'inbound' | 'outbound';
  summary: string;
  duration_seconds?: number | null;
  logged_at?: string;
}

export interface ClientOverview {
  kpis: {
    projects: number; active_projects: number; open_opportunities: number; open_opportunity_value: number; won_value: number;
    invoiced: number; collected: number; outstanding: number; overdue_invoices: number; documents: number; communications: number; contacts: number;
  };
  projects: { id: number; project_code: string; name: string; status: string; start_date: string | null; end_date: string | null; site_address: string | null }[];
  opportunities: { id: number; lead_id: number | null; opportunity_number: string; title: string; project_type: string | null; location: string | null; estimated_value: string | number | null; expected_start_date: string | null; status: string; stage: string | null; probability: number | null }[];
  boqs: { id: number; project_id: number | null; lead_id: number | null; boq_code: string; version: number; status: string; project: string | null;
    estimates: { id: number; estimate_number: string; version: number; status: string; total_cost: string | number; selling_price: string | number }[] }[];
  proposals: { id: number; lead_id: number; proposal_code: string; version: number; status: string; created_at: string }[];
  invoices: { id: number; project: string | null; invoice_number: string; invoice_date: string; due_date: string | null; amount: string | number; status: string; paid: number; balance: number; overdue: boolean }[];
  payments: { id: number; invoice_number: string; amount: string | number; received_date: string; mode: string | null; reference_no: string | null }[];
  timeline: { type: string; title: string; detail: string; at: string }[];
}
