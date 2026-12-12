import type { ApprovalSummary } from '../../shared/components/ApprovalProgress';

export type ExpenseStatus = 'pending' | 'approved' | 'rejected';
export type InvoiceStatus = 'draft' | 'sent' | 'partially_paid' | 'paid' | 'overdue';
export type PaymentMode = 'cash' | 'cheque' | 'bank_transfer' | 'upi' | 'other';
export type ExpensePaymentMode = 'cash' | 'bank_transfer' | 'upi' | 'cheque' | 'card' | 'petty_cash';
export type CostCategory = 'material' | 'labour' | 'subcontract' | 'equipment' | 'overheads' | 'site_expenses' | 'other';
export const COST_CATEGORIES: CostCategory[] = ['material', 'labour', 'subcontract', 'equipment', 'overheads', 'site_expenses', 'other'];

export interface PaginatedResponse<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page?: number; total: number };
}

type Named = { id: number; name: string };

export interface Expense {
  id: number;
  project_id: number;
  project?: Named | null;
  cost_center?: { id: number; code: string; name: string } | null;
  submitted_by?: Named | null;
  category: CostCategory;
  description: string | null;
  vendor_name: string | null;
  bill_no: string | null;
  amount: string | number;
  payment_mode: ExpensePaymentMode;
  expense_date: string;
  status: ExpenseStatus;
  rejection_reason: string | null;
  approval?: ApprovalSummary | null;
}

export interface CreateExpensePayload {
  project_id: number;
  cost_center_id?: number;
  category: CostCategory;
  description?: string;
  vendor_name?: string;
  bill_no?: string;
  amount: number;
  payment_mode: ExpensePaymentMode;
  expense_date: string;
}

export interface InvoiceItem {
  id?: number;
  description: string;
  hsn_sac?: string | null;
  quantity: number;
  unit?: string | null;
  rate: number;
  gst_rate: number;
  taxable_amount?: number;
  tax_amount?: number;
}

export interface Payment {
  id: number;
  amount: string | number;
  received_date: string;
  mode: PaymentMode;
  reference_no: string | null;
}

export interface Invoice {
  id: number;
  invoice_number: string;
  project_id: number;
  project?: { id: number; name: string; code: string } | null;
  client?: Named | null;
  client_gstin?: string | null;
  invoice_date: string | null;
  supply_type: 'intra_state' | 'inter_state' | 'exempt';
  place_of_supply: string | null;
  subtotal: string | number;
  cgst: string | number;
  sgst: string | number;
  igst: string | number;
  retention_amount: string | number;
  amount: string | number;
  total_paid: number;
  balance_due: number;
  due_date: string | null;
  status: InvoiceStatus;
  notes: string | null;
  items?: InvoiceItem[];
  payments?: Payment[];
}

export interface CreateTaxInvoicePayload {
  project_id: number;
  client_id: number;
  invoice_date?: string;
  due_date?: string;
  place_of_supply?: string;
  exempt?: boolean;
  retention_amount?: number;
  notes?: string;
  items: InvoiceItem[];
}

export interface RecordPaymentPayload {
  amount: number;
  received_date: string;
  mode: PaymentMode;
  reference_no?: string;
}

export interface CostCenter {
  id: number;
  project_id: number;
  code: string;
  name: string;
  description: string | null;
}

export interface BudgetLine {
  id?: number;
  category: CostCategory;
  cost_center_id: number | null;
  amount: number;
  notes?: string | null;
  cost_center?: { id: number; code: string; name: string } | null;
}

export interface BudgetSummary {
  project: { id: number; name: string; code: string };
  approved_budget: number | null;
  allocated: number;
  unallocated: number | null;
  actual: number;
  variance: number;
  rows: { category: CostCategory; budget: number; actual: number; variance: number; utilization_percent: number | null }[];
}

export interface PettyCashEntry {
  id: number;
  project_id: number;
  type: 'fund' | 'expense' | 'return';
  voucher_no: string;
  category: CostCategory | null;
  amount: string | number;
  purpose: string | null;
  date: string;
  expense_id: number | null;
  handler?: Named | null;
}

export interface ProfitAndLoss {
  period: { from: string; to: string };
  revenue: number;
  costs: Record<CostCategory, number>;
  total_cost: number;
  draft_invoiced?: number;
  draft_count?: number;
  gross_profit: number;
  margin_percent: number | null;
}

export interface CashFlow {
  period: { from: string; to: string };
  months: {
    month: string;
    inflow: number;
    outflow: number;
    outflow_breakdown: { expenses: number; petty_cash: number; contractor_bills: number; wages: number };
    net: number;
    cumulative: number;
  }[];
  total_inflow: number;
  total_outflow: number;
  net: number;
}

export type AgingBucket = 'current' | '1_30' | '31_60' | '61_90' | '90_plus';

export interface Receivables {
  total: number;
  aging: Record<AgingBucket, number>;
  invoices: { id: number; invoice_number: string; client: string; project: string; due_date: string | null; amount: number; paid: number; balance: number; days_overdue: number; bucket: AgingBucket }[];
}

export interface Payables {
  total: number;
  by_type: { contractor_bills: number; purchase_orders: number; wages: number };
  items: { type: 'contractor_bill' | 'purchase_order' | 'wages'; id: number; reference: string; party: string | null; amount: number; since: string }[];
}

export interface ProjectProfitability {
  project_id: number;
  code: string;
  name: string;
  status: string;
  budget: number;
  invoiced: number;
  collected: number;
  cost: number;
  profit: number;
  margin_percent: number | null;
  budget_used_percent: number | null;
}
