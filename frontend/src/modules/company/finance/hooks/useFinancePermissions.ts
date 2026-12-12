import { useFeatureFlag } from '../../shared/hooks/useFeatureFlag';

export function useFinancePermissions() {
  return {
    canViewExpenses: useFeatureFlag('FINANCE', 'FINANCE.EXPENSE_MANAGEMENT', 'FINANCE.EXPENSE_MANAGEMENT.view'),
    canSubmitExpense: useFeatureFlag('FINANCE', 'FINANCE.EXPENSE_MANAGEMENT', 'FINANCE.EXPENSE_MANAGEMENT.create'),
    canApproveExpense: useFeatureFlag('FINANCE', 'FINANCE.EXPENSE_MANAGEMENT', 'FINANCE.EXPENSE_MANAGEMENT.approve'),
    canViewInvoices: useFeatureFlag('FINANCE', 'FINANCE.REVENUE_MANAGEMENT', 'FINANCE.REVENUE_MANAGEMENT.view'),
    canCreateInvoice: useFeatureFlag('FINANCE', 'FINANCE.REVENUE_MANAGEMENT', 'FINANCE.REVENUE_MANAGEMENT.create'),
    canSendInvoice: useFeatureFlag('FINANCE', 'FINANCE.REVENUE_MANAGEMENT', 'FINANCE.REVENUE_MANAGEMENT.edit'),
    canRecordPayment: useFeatureFlag('FINANCE', 'FINANCE.REVENUE_MANAGEMENT', 'FINANCE.REVENUE_MANAGEMENT.create'),
    canViewBudget: useFeatureFlag('FINANCE', 'FINANCE.BUDGET_MANAGEMENT', 'FINANCE.BUDGET_MANAGEMENT.view'),
    canManageBudget: useFeatureFlag('FINANCE', 'FINANCE.BUDGET_MANAGEMENT', 'FINANCE.BUDGET_MANAGEMENT.create'),
    canViewReports: useFeatureFlag('FINANCE', 'FINANCE.FINANCIAL_REPORTING', 'FINANCE.FINANCIAL_REPORTING.view'),
  };
}
