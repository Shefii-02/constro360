import { API_BASE_URL } from '../../../../services/apiBase';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type {
  BudgetLine, BudgetSummary, CashFlow, CostCenter, CreateExpensePayload, CreateTaxInvoicePayload, Expense,
  Invoice, InvoiceStatus, PaginatedResponse, Payables, PettyCashEntry, ProfitAndLoss, ProjectProfitability,
  Receivables, RecordPaymentPayload,
} from '../types/finance.types';

const clean = (p: object | void) => Object.fromEntries(Object.entries(p ?? {}).filter(([, v]) => v !== undefined && v !== ''));
type Period = { project_id?: number; from?: string; to?: string } | void;

export const financeApi = createApi({
  reducerPath: 'financeApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_BASE_URL}/finance`,
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('auth_token');
      if (token) headers.set('Authorization', `Bearer ${token}`);
      headers.set('Accept', 'application/json');
      return headers;
    },
  }),
  tagTypes: ['Expense', 'Invoice', 'PettyCash', 'Budget', 'CostCenter', 'Report'],
  endpoints: (builder) => ({
    // ---- expenses
    getExpenses: builder.query<PaginatedResponse<Expense>, { project_id?: number; status?: string; category?: string; page?: number } | void>({
      query: (p) => ({ url: '/expenses', params: clean(p) }),
      providesTags: ['Expense'],
    }),
    createExpense: builder.mutation<{ data: Expense }, CreateExpensePayload>({
      query: (body) => ({ url: '/expenses', method: 'POST', body }),
      invalidatesTags: ['Expense'],
    }),
    approveExpense: builder.mutation<{ data: Expense }, number>({
      query: (id) => ({ url: `/expenses/${id}/approve`, method: 'PATCH' }),
      invalidatesTags: ['Expense', 'PettyCash', 'Budget', 'Report'],
    }),
    rejectExpense: builder.mutation<{ data: Expense }, { id: number; reason?: string }>({
      query: ({ id, reason }) => ({ url: `/expenses/${id}/reject`, method: 'PATCH', body: { reason } }),
      invalidatesTags: ['Expense'],
    }),

    // ---- petty cash
    getPettyCash: builder.query<{ balance: number } & PaginatedResponse<PettyCashEntry>, number>({
      query: (projectId) => ({ url: '/petty-cash', params: { project_id: projectId } }),
      providesTags: ['PettyCash'],
    }),
    recordPettyCash: builder.mutation<{ data: PettyCashEntry; balance: number }, Omit<PettyCashEntry, 'id' | 'voucher_no' | 'expense_id' | 'handler'>>({
      query: (body) => ({ url: '/petty-cash', method: 'POST', body }),
      invalidatesTags: ['PettyCash', 'Budget', 'Report'],
    }),

    // ---- invoices
    getInvoices: builder.query<PaginatedResponse<Invoice>, { project_id?: number; client_id?: number; status?: InvoiceStatus | ''; search?: string } | void>({
      query: (p) => ({ url: '/invoices', params: clean(p) }),
      providesTags: ['Invoice'],
    }),
    getInvoice: builder.query<{ data: Invoice }, number>({
      query: (id) => `/invoices/${id}`,
      providesTags: ['Invoice'],
    }),
    createTaxInvoice: builder.mutation<{ data: Invoice }, CreateTaxInvoicePayload>({
      query: (body) => ({ url: '/tax-invoices', method: 'POST', body }),
      invalidatesTags: ['Invoice', 'Report'],
    }),
    sendInvoice: builder.mutation<{ data: Invoice }, number>({
      query: (id) => ({ url: `/invoices/${id}/send`, method: 'PATCH' }),
      invalidatesTags: ['Invoice', 'Report'],
    }),
    recordPayment: builder.mutation<{ data: Invoice }, { invoiceId: number; payload: RecordPaymentPayload }>({
      query: ({ invoiceId, payload }) => ({ url: `/invoices/${invoiceId}/payments`, method: 'POST', body: payload }),
      invalidatesTags: ['Invoice', 'Report'],
    }),

    // ---- budgets
    getCostCenters: builder.query<{ data: CostCenter[] }, number>({
      query: (projectId) => ({ url: '/cost-centers', params: { project_id: projectId } }),
      providesTags: ['CostCenter'],
    }),
    createCostCenter: builder.mutation<{ data: CostCenter }, { project_id: number; code: string; name: string; description?: string }>({
      query: (body) => ({ url: '/cost-centers', method: 'POST', body }),
      invalidatesTags: ['CostCenter'],
    }),
    getBudget: builder.query<{ data: { lines: BudgetLine[]; summary: BudgetSummary } }, number>({
      query: (projectId) => `/projects/${projectId}/budget`,
      providesTags: ['Budget'],
    }),
    saveBudget: builder.mutation<{ data: { lines: BudgetLine[]; summary: BudgetSummary } }, { projectId: number; lines: BudgetLine[] }>({
      query: ({ projectId, lines }) => ({ url: `/projects/${projectId}/budget`, method: 'PUT', body: { lines } }),
      invalidatesTags: ['Budget', 'Report'],
    }),

    // ---- reports
    getProfitAndLoss: builder.query<{ data: ProfitAndLoss }, Period>({
      query: (p) => ({ url: '/reports/profit-loss', params: clean(p) }),
      providesTags: ['Report'],
    }),
    getCashFlow: builder.query<{ data: CashFlow }, Period>({
      query: (p) => ({ url: '/reports/cash-flow', params: clean(p) }),
      providesTags: ['Report'],
    }),
    getReceivables: builder.query<{ data: Receivables }, { project_id?: number } | void>({
      query: (p) => ({ url: '/reports/receivables', params: clean(p) }),
      providesTags: ['Report'],
    }),
    getPayables: builder.query<{ data: Payables }, { project_id?: number } | void>({
      query: (p) => ({ url: '/reports/payables', params: clean(p) }),
      providesTags: ['Report'],
    }),
    getProjectProfitability: builder.query<{ data: ProjectProfitability[] }, void>({
      query: () => '/reports/project-profitability',
      providesTags: ['Report'],
    }),
  }),
});

export const {
  useGetExpensesQuery,
  useCreateExpenseMutation,
  useApproveExpenseMutation,
  useRejectExpenseMutation,
  useGetPettyCashQuery,
  useRecordPettyCashMutation,
  useGetInvoicesQuery,
  useGetInvoiceQuery,
  useCreateTaxInvoiceMutation,
  useSendInvoiceMutation,
  useRecordPaymentMutation,
  useGetCostCentersQuery,
  useCreateCostCenterMutation,
  useGetBudgetQuery,
  useSaveBudgetMutation,
  useGetProfitAndLossQuery,
  useGetCashFlowQuery,
  useGetReceivablesQuery,
  useGetPayablesQuery,
  useGetProjectProfitabilityQuery,
} = financeApi;
