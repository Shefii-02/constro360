export type PoStatus = 'draft' | 'sent' | 'acknowledged' | 'partially_received' | 'completed' | 'cancelled';

export interface PoItem {
  id: number;
  material?: { id: number; name: string; unit: string };
  quantity: number;
  rate: number;
  amount: number;
  received_qty?: number;
}

export interface PurchaseOrder {
  id: number;
  po_number: string;
  status: PoStatus;
  total_amount: number;
  vendor?: { id: number; name: string };
  requisition_id: number;
  items?: PoItem[];
}

export interface PoItemInput {
  material_id: number;
  quantity: number;
  rate: number;
}

export interface CreatePoPayload {
  requisition_id: number;
  vendor_id: number;
  items: PoItemInput[];
}

export interface GrnItemInput {
  po_item_id: number;
  received_qty: number;
  accepted_qty?: number;
  rejected_qty?: number;
}

export interface CreateGrnPayload {
  po_id: number;
  items: GrnItemInput[];
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}

export interface MaterialRequestRow {
  id: number;
  project_id: number;
  quantity: number | string;
  required_by_date: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'fulfilled';
  material?: { id: number; name: string; unit: string };
  requested_by?: { id: number; name: string } | null;
  requestedBy?: { id: number; name: string } | null;
}

export interface RequisitionRow {
  id: number;
  project_id: number;
  status: 'draft' | 'pending_approval' | 'approved' | 'rejected';
  material_request?: MaterialRequestRow | null;
  materialRequest?: MaterialRequestRow | null;
  created_by?: { id: number; name: string } | null;
  createdBy?: { id: number; name: string } | null;
}

export interface GrnRow {
  id: number;
  grn_number: string;
  received_date: string;
  received_qty: number | string | null;
  accepted_qty: number | string | null;
  rejected_qty: number | string | null;
  purchase_order?: { id: number; po_number: string; vendor?: { id: number; name: string } | null } | null;
  purchaseOrder?: { id: number; po_number: string; vendor?: { id: number; name: string } | null } | null;
  received_by?: { id: number; name: string } | null;
  receivedBy?: { id: number; name: string } | null;
}

export interface ProcurementAnalytics {
  totals: { spend: number; open_orders: number; open_value: number; pending_requests: number; pending_requisitions: number };
  spend_by_vendor: { id: number; name: string; orders: number; spend: string | number }[];
  monthly_spend: { month: string; orders: number; spend: string | number }[];
  delivery_performance: {
    id: number; name: string; receipts: number; received_qty: number; accepted_qty: number;
    rejected_qty: number; acceptance_rate: number | null; avg_lead_days: number | null;
  }[];
}

export interface GrnDetail {
  id: number;
  grn_number: string;
  po_id: number;
  po_number: string | null;
  vendor: string | null;
  received_date: string;
  received_by: string | null;
  created_at: string | null;
  items: { po_item_id: number; material_id: number | null; ordered_qty: number | null; received_qty: number; accepted_qty: number; rejected_qty: number }[];
}
