export type ContractorStatus = 'active' | 'inactive';
export type WorkOrderStatus = 'active' | 'completed' | 'terminated';
export type BillStatus = 'submitted' | 'approved' | 'paid' | 'rejected';

export interface Contractor {
  id: number;
  name: string;
  trade_type: string | null;
  contact_info: string | null;
  status: ContractorStatus;
  average_rating?: number | null;
  work_orders_count?: number;
}

export interface CreateContractorPayload {
  name: string;
  trade_type?: string;
  contact_info?: string;
}

export interface WorkOrder {
  id: number;
  project_id: number;
  contractor?: { id: number; name: string };
  scope_of_work: string | null;
  value: number;
  remaining_value: number;
  status: WorkOrderStatus;
}

export interface CreateWorkOrderPayload {
  project_id: number;
  contractor_id: number;
  scope_of_work?: string;
  value: number;
  start_date?: string;
  end_date?: string;
}

export interface RunningBill {
  id: number;
  work_order_id: number;
  bill_number: string;
  period: string | null;
  amount_claimed: number;
  amount_approved: number | null;
  status: BillStatus;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}

export interface WorkOrderRow {
  id: number;
  project_id: number;
  project_name: string | null;
  contractor?: { id: number; name: string; trade_type: string | null };
  scope_of_work: string | null;
  value: string | number;
  start_date: string | null;
  end_date: string | null;
  status: WorkOrderStatus;
  billed_amount: number;
  paid_amount: number;
  remaining_value: number;
}

export interface RunningBillRow {
  id: number;
  work_order_id: number;
  bill_number: string;
  period: string | null;
  amount_claimed: string | number;
  amount_approved: string | number | null;
  retention_amount?: string | number | null;
  tds_amount?: string | number | null;
  other_deductions?: string | number | null;
  net_payable?: string | number | null;
  status: BillStatus;
  submitted_at: string | null;
  work_order?: { id: number; value: string | number; contractor?: { id: number; name: string } | null } | null;
  workOrder?: { id: number; value: string | number; contractor?: { id: number; name: string } | null } | null;
}

export interface LedgerRow {
  id: number;
  name: string;
  trade_type: string | null;
  active_work_orders: number;
  contracted: number;
  billed: number;
  paid: number;
  outstanding: number;
  pending_bills: number;
  average_rating: number | null;
}

export interface LedgerResponse {
  data: LedgerRow[];
  totals: { contracted: number; billed: number; paid: number; outstanding: number };
}
