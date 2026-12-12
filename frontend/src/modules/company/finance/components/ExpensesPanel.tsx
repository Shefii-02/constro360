import { useState, type FormEvent } from 'react';
import { useApproveExpenseMutation, useCreateExpenseMutation, useGetExpensesQuery, useRejectExpenseMutation } from '../api/financeApi';
import { COST_CATEGORIES, type CostCategory, type CreateExpensePayload, type ExpensePaymentMode } from '../types/finance.types';
import { Button, EmptyState, ErrorState, Field, Input, LoadingState, Select, StatusBadge, Table, Tbody, Td, Textarea, Th, Thead, Tr } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { ProjectSelect } from '../../shared/components/ProjectSelect';
import { ApprovalProgress, isInApproval } from '../../shared/components/ApprovalProgress';
import { formatMoney, humanize, today } from '../../shared/utils/format';
import { useFinancePermissions } from '../hooks/useFinancePermissions';
import { num, runWithToast } from './shared';

const MODES: ExpensePaymentMode[] = ['cash', 'petty_cash', 'bank_transfer', 'upi', 'cheque', 'card'];

export function ExpensesPanel({ projectId }: { projectId?: number }) {
  const { canSubmitExpense, canApproveExpense } = useFinancePermissions();
  const [status, setStatus] = useState('pending');
  const [open, setOpen] = useState(false);
  const [rejecting, setRejecting] = useState<number | null>(null);
  const [reason, setReason] = useState('');
  const { data, isLoading, isError } = useGetExpensesQuery({ project_id: projectId, status: status || undefined });
  const [create, createState] = useCreateExpenseMutation();
  const [approve] = useApproveExpenseMutation();
  const [reject] = useRejectExpenseMutation();
  const [form, setForm] = useState<Partial<CreateExpensePayload>>({ project_id: projectId, category: 'site_expenses', payment_mode: 'cash', expense_date: today() });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    runWithToast(() => create({ ...form, project_id: form.project_id ?? projectId } as CreateExpensePayload).unwrap(), 'Expense submitted — routed to its approval workflow', () => {
      setOpen(false);
      setForm({ project_id: projectId, category: 'site_expenses', payment_mode: 'cash', expense_date: today() });
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between gap-2">
        <Select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="pending">Pending approval</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="">All</option>
        </Select>
        {canSubmitExpense && <Button onClick={() => setOpen(true)}>+ Submit expense</Button>}
      </div>
      {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load expenses." /> : !data?.data.length ? (
        <EmptyState title="No expenses here" hint="Site expenses submitted by engineers appear here for approval." />
      ) : (
        <Table>
          <Thead><tr><Th>Date</Th><Th>Project</Th><Th>Category</Th><Th>Details</Th><Th>Amount</Th><Th>Paid via</Th><Th>By</Th><Th>Status</Th><Th /></tr></Thead>
          <Tbody>
            {data.data.map((x) => (
              <Tr key={x.id}>
                <Td>{x.expense_date}</Td>
                <Td>{x.project?.name ?? x.project_id}</Td>
                <Td className="capitalize">{humanize(x.category)}</Td>
                <Td className="text-xs">
                  {x.description ?? '—'}
                  {(x.vendor_name || x.bill_no) && <span className="block text-[--steel]">{[x.vendor_name, x.bill_no && `Bill ${x.bill_no}`].filter(Boolean).join(' · ')}</span>}
                  {x.rejection_reason && <span className="block text-[--rust]">Rejected: {x.rejection_reason}</span>}
                </Td>
                <Td>{formatMoney(num(x.amount))}</Td>
                <Td className="capitalize">{humanize(x.payment_mode)}</Td>
                <Td>{x.submitted_by?.name ?? '—'}</Td>
                <Td><div className="flex flex-col gap-1 items-start"><StatusBadge status={x.status} /><ApprovalProgress approval={x.approval} /></div></Td>
                <Td className="text-right whitespace-nowrap">
                  {canApproveExpense && x.status === 'pending' && !isInApproval(x.approval) && (
                    <>
                      <Button variant="ghost" onClick={() => runWithToast(() => approve(x.id).unwrap(), 'Expense approved')}>Approve</Button>
                      <Button variant="danger" onClick={() => { setRejecting(x.id); setReason(''); }}>Reject</Button>
                    </>
                  )}
                </Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Submit site expense" width="max-w-lg">
        <form onSubmit={submit} className="space-y-4">
          {!projectId && <Field label="Project"><ProjectSelect required value={form.project_id} onChange={(id) => setForm({ ...form, project_id: id })} /></Field>}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category">
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as CostCategory })}>
                {COST_CATEGORIES.map((c) => <option key={c} value={c}>{humanize(c)}</option>)}
              </Select>
            </Field>
            <Field label="Amount"><Input type="number" step="0.01" min={0.01} required value={form.amount ?? ''} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} /></Field>
            <Field label="Date"><Input type="date" max={today()} required value={form.expense_date} onChange={(e) => setForm({ ...form, expense_date: e.target.value })} /></Field>
            <Field label="Paid via">
              <Select value={form.payment_mode} onChange={(e) => setForm({ ...form, payment_mode: e.target.value as ExpensePaymentMode })}>
                {MODES.map((m) => <option key={m} value={m}>{humanize(m)}</option>)}
              </Select>
            </Field>
            <Field label="Vendor"><Input value={form.vendor_name ?? ''} onChange={(e) => setForm({ ...form, vendor_name: e.target.value })} /></Field>
            <Field label="Bill no."><Input value={form.bill_no ?? ''} onChange={(e) => setForm({ ...form, bill_no: e.target.value })} /></Field>
          </div>
          <Field label="Description"><Textarea rows={2} value={form.description ?? ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={createState.isLoading}>Submit</Button>
          </div>
        </form>
      </Modal>

      <Modal open={rejecting !== null} onClose={() => setRejecting(null)} title="Reject expense">
        <div className="space-y-4">
          <Field label="Reason"><Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRejecting(null)}>Cancel</Button>
            <Button onClick={() => runWithToast(() => reject({ id: rejecting!, reason: reason || undefined }).unwrap(), 'Expense rejected', () => setRejecting(null))}>Reject</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
