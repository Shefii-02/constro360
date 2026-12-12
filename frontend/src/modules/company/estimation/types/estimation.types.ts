export type BoqItemType =
  | 'material'
  | 'labour'
  | 'equipment'
  | 'subcontract'
  | 'other';

export type BoqStatus =
  | 'draft'
  | 'review'
  | 'approved'
  | 'rejected';

export type EstimateStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'sent'
  | 'client_approved'
  | 'expired';

export type ProposalStatus =
  | 'draft'
  | 'sent'
  | 'viewed'
  | 'negotiation'
  | 'approved'
  | 'rejected'
  | 'expired';

export interface Opportunity {
  id: number;
  opportunity_number?: string;
  name: string;
  project_type?: string | null;
  client_name?: string | null;
  location?: string | null;
  area_sqft?: number | null;
  capacity?: number | null;
  expected_value?: number | null;
  expected_start?: string | null;
  stage?: string | null;
  probability?: number | null;
  description?: string | null;
}

export interface Boq {
  id: number;
  opportunity_id: number;
  boq_number: string;
  revision: number;
  title: string;
  description?: string | null;
  status: BoqStatus;
  total_quantity?: number;
  estimated_material_cost?: number;
  estimated_labour_cost?: number;
  estimated_equipment_cost?: number;
  estimated_total_cost?: number;
  created_at?: string;
  updated_at?: string;
  items?: BoqItem[];
  items_count?: number;
  total_amount?: number;

  boq_code: string;
  name: string;
  lead_id?: number | null;
  project_id?: number | null;
  estimated_subcontract_cost?: number | null;
  estimated_other_cost?: number | null;

  project_name?: string | null;

  client?: {
    id: number;
    name: string;
  } | null;

  opportunity?: {
    id: number;
    name: string;
  } | null;

  created_by?: {
    id: number;
    name: string;
  } | null;

}

export interface BoqItem {
  id: number;
  boq_id: number;
  item_no: string;
  item_type: BoqItemType;
  category: string;
  description: string;

  material_id?: number | null;
  labour_type_id?: number | null;
  equipment_id?: number | null;

  quantity: number;
  unit: string;

  material_quantity?: number | null;
  labour_quantity?: number | null;
  equipment_quantity?: number | null;

  material_rate?: number | null;
  labour_rate?: number | null;
  equipment_rate?: number | null;

  estimated_amount: number;

  vendor_id?: number | null;
  vendor_rate?: number | null;

  notes?: string | null;
  code?: string | null;
  boq_item_master_id?: number | null;
  rate: number;

}

export interface Material {
  id: number;
  name: string;
  code?: string | null;
  category?: string | null;
  unit: string;
  default_rate?: number | null;
  status?: string;
}

export interface LabourType {
  id: number;
  name: string;
  code?: string | null;
  unit: string;
  default_rate?: number | null;
}

export interface Equipment {
  id: number;
  name: string;
  code?: string | null;
  unit: string;
  default_rate?: number | null;
}

export interface Vendor {
  id: number;
  name: string;
  code?: string | null;
  phone?: string | null;
  email?: string | null;
  status?: string;
}

export interface VendorMaterialRate {
  id: number;
  vendor_id: number;
  material_id: number;
  material?: Material;
  vendor?: Vendor;
  rate: number;
  effective_from: string;
  effective_to?: string | null;
  status: 'active' | 'inactive';
  source?: string | null;
}

export interface VendorRateComparison {
  material_id: number;
  material_name: string;
  unit: string;
  internal_rate: number;
  vendors: {
    vendor_id: number;
    vendor_name: string;
    rate: number;
    difference: number;
    difference_percent: number;
    effective_from?: string | null;
  }[];
  lowest_vendor_id?: number | null;
  lowest_vendor_rate?: number | null;
}

export interface EstimateItem {
  id?: number;
  boq_item_id?: number | null;
  description: string;
  item_type: BoqItemType;
  quantity: number;
  unit: string;
  rate: number;
  amount: number;
  notes?: string | null;
}

export interface Estimate {
  id: number;
  opportunity_id: number;
  boq_id?: number | null;
  estimate_number: string;
  revision: number;
  estimate_date: string;
  valid_until?: string | null;

  name?: string;
  material_cost?: number;
  labour_cost?: number;
  equipment_cost?: number;
  subcontractor_cost?: number;
  other_cost?: number;
  overhead?: number;
  profit?: number;

  subtotal: number;
  overhead_amount: number;
  contingency_amount: number;
  profit_amount: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;

  status: EstimateStatus;
  scope_of_work?: string | null;
  payment_terms?: string | null;
  terms_conditions?: string | null;
  notes?: string | null;

  created_by?: number | null;
  approved_by?: number | null;
  approved_at?: string | null;
  sent_at?: string | null;
  client_approved_at?: string | null;

  items?: EstimateItem[];
}

export interface Proposal {
  id: number;
  estimate_id: number;
  proposal_number: string;
  revision: number;
  title: string;
  status: ProposalStatus;
  client_name: string;
  project_name: string;
  total_amount: number;
  valid_until?: string | null;
  document_url?: string | null;
  sent_at?: string | null;
  approved_at?: string | null;
}

export interface DuplicateMaterialMatch {
  material_id: number;
  material_name: string;
  existing_item_id: number;
  existing_item_no: string;
  existing_quantity: number;
  new_quantity: number;
  unit: string;
  message: string;
}

export interface CostAnalytics {
  direct_cost: number;
  material_cost: number;
  labour_cost: number;
  equipment_cost: number;
  other_cost: number;
  overhead: number;
  contingency: number;
  profit: number;
  discount: number;
  tax: number;
  total: number;
  profit_percent: number;
  material_percent: number;
  labour_percent: number;
  equipment_percent: number;
  vendor_saving_potential: number;
}

