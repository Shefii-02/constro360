import { useState, type FormEvent } from 'react';
import {
  useApproveRunningBillMutation, useCompleteWorkOrderMutation, useCreateWorkOrderMutation, useGetContractorLedgerQuery,
  useGetContractorsQuery, useGetRunningBillsQuery, useGetWorkOrdersQuery, useMarkBillPaidMutation,
  useRejectRunningBillMutation, useSubmitRunningBillMutation,
} from '../api/contractorApi';
import { Button, EmptyState, ErrorState, Field, Input, LoadingState, Select, StatCard, StatusBadge, Table, Tbody, Td, Textarea, Th, Thead, Tr } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { ProjectSelect } from '../../shared/components/ProjectSelect';
import { formatMoney } from '../../shared/utils/format';
import { Bar, runWithToast } from '../../finance/components/shared';
import { useContractorPermissions } from '../hooks/useContractorPermissions';
import type { CreateWorkOrderPayload } from '../types/contractor.types';

const n = (v: unknown) => Number(v ?? 0);

export function WorkOrdersPanel() {
  const { canCreateWorkOrder } = useContractorPermissions();
  const [status, setStatus] = useState('active');
  const [open, setOpen] = useState(false);
  const [billFor, setBillFor] = useState<number | null>(null);
  const [claim, setClaim] = useState({ period: '', amount: '' });
  const { data, isLoading, isError } = useGetWorkOrdersQuery({ status });
  const { data: contractors } = useGetContractorsQuery();
  const [create, createState] = useCreateWorkOrderMutation();
  const [complete] = useCompleteWorkOrderMutation();
  const [submitBill, billState] = useSubmitRunningBillMutation();
  const [form, setForm] = useState<Partial<CreateWorkOrderPayload>>({});

  const submit = (e: FormEvent) => {
    e.preventDefault();
    runWithToast(() => create(form as CreateWorkOrderPayload).unwrap(), 'Work order created', () => { setOpen(false); setForm({}); });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between gap-2">
        <Select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
          <option value="terminated">Terminated</option>
          <option value="">All</option>
        </Select>
        {canCreateWorkOrder && <Button onClick={() => setOpen(true)}>+ New work order</Button>}
      </div>
      {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load work orders." /> : !data?.data.length ? (
        <EmptyState title="No work orders" hint="Create a work order to assign scope to a contractor." />
      ) : (
        <Table>
          <Thead><tr><Th>WO</Th><Th>Contractor</Th><Th>Project</Th><Th>Value</Th><Th>Billed</Th><Th>Remaining</Th><Th>Status</Th><Th /></tr></Thead>
          <Tbody>
            {data.data.map((w) => (
              <Tr key={w.id}>
                <Td>WO-{w.id}</Td>
                <Td>{w.contractor?.name ?? '—'}<span className="block text-xs text-[--steel]">{w.scope_of_work}</span></Td>
                <Td>{w.project_name ?? w.project_id}</Td>
                <Td>{formatMoney(n(w.value))}</Td>
                <Td className="min-w-[120px]">{formatMoney(w.billed_amount)}<Bar value={w.billed_amount} max={n(w.value)} /></Td>
                <Td>{formatMoney(w.remaining_value)}</Td>
                <Td><StatusBadge status={w.status} /></Td>
                <Td className="space-x-3 whitespace-nowrap">
                  {w.status === 'active' && <>
                    <button className="text-[--navy] text-xs font-medium" onClick={() => { setBillFor(w.id); setClaim({ period: '', amount: '' }); }}>Submit bill</button>
                    <button className="text-[--green] text-xs font-medium" onClick={() => runWithToast(() => complete(w.id).unwrap(), 'Work order completed')}>Complete</button>
                  </>}
                </Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="New work order" width="max-w-lg">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Project"><ProjectSelect required value={form.project_id} onChange={(id) => setForm({ ...form, project_id: id })} /></Field>
          <Field label="Contractor">
            <Select required value={form.contractor_id ?? ''} onChange={(e) => setForm({ ...form, contractor_id: Number(e.target.value) || undefined })}>
              <option value="">Select contractor…</option>
              {contractors?.data.filter((c) => c.status === 'active').map((c) => <option key={c.id} value={c.id}>{c.name}{c.trade_type ? ` · ${c.trade_type}` : ''}</option>)}
            </Select>
          </Field>
          <Field label="Scope of work"><Textarea rows={3} value={form.scope_of_work ?? ''} onChange={(e) => setForm({ ...form, scope_of_work: e.target.value })} /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Value (₹)"><Input required type="number" min="1" step="0.01" value={form.value ?? ''} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} /></Field>
            <Field label="Start"><Input type="date" value={form.start_date ?? ''} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></Field>
            <Field label="End"><Input type="date" value={form.end_date ?? ''} onChange={(e) => setForm({ ...form, end_date: e.target.value })} /></Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={createState.isLoading}>Create</Button>
          </div>
        </form>
      </Modal>

      <Modal open={billFor !== null} onClose={() => setBillFor(null)} title="Submit running bill">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            runWithToast(() => submitBill({ work_order_id: billFor!, period: claim.period || undefined, amount_claimed: Number(claim.amount) }).unwrap(), 'Bill submitted', () => setBillFor(null));
          }}
        >
          <Field label="Period"><Input placeholder="e.g. Oct 2026" value={claim.period} onChange={(e) => setClaim({ ...claim, period: e.target.value })} /></Field>
          <Field label="Amount claimed (₹)"><Input required type="number" min="1" step="0.01" value={claim.amount} onChange={(e) => setClaim({ ...claim, amount: e.target.value })} /></Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setBillFor(null)}>Cancel</Button>
            <Button type="submit" disabled={billState.isLoading}>Submit</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function RunningBillsPanel() {
  const { canApproveBill } = useContractorPermissions();
  const [status, setStatus] = useState('submitted');
  const { data, isLoading, isError } = useGetRunningBillsQuery({ status });
  const [approve] = useApproveRunningBillMutation();
  const [reject] = useRejectRunningBillMutation();
  const [markPaid] = useMarkBillPaidMutation();

  return (
    <div className="space-y-4">
      <Select value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="submitted">Awaiting approval</option>
        <option value="approved">Approved (unpaid)</option>
        <option value="paid">Paid</option>
        <option value="rejected">Rejected</option>
        <option value="">All</option>
      </Select>
      {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load running bills." /> : !data?.data.length ? (
        <EmptyState title="No bills here" />
      ) : (
        <Table>
          <Thead><tr><Th>Bill</Th><Th>Contractor</Th><Th>Period</Th><Th>Claimed</Th><Th>Approved</Th><Th>Retention</Th><Th>TDS</Th><Th>Net payable</Th><Th>Status</Th><Th /></tr></Thead>
          <Tbody>
            {data.data.map((b) => (
              <Tr key={b.id}>
                <Td>{b.bill_number}</Td>
                <Td>{(b.work_order ?? b.workOrder)?.contractor?.name ?? '—'}</Td>
                <Td>{b.period ?? '—'}</Td>
                <Td>{formatMoney(n(b.amount_claimed))}</Td>
                <Td>{b.amount_approved != null ? formatMoney(n(b.amount_approved)) : '—'}</Td>
                <Td>{b.retention_amount != null ? formatMoney(n(b.retention_amount)) : '—'}</Td>
                <Td>{b.tds_amount != null ? formatMoney(n(b.tds_amount)) : '—'}</Td>
                <Td className="font-medium">{b.net_payable != null ? formatMoney(n(b.net_payable)) : '—'}</Td>
                <Td><StatusBadge status={b.status} /></Td>
                <Td className="space-x-3 whitespace-nowrap">
                  {canApproveBill && b.status === 'submitted' && <>
                    <button className="text-[--green] text-xs font-medium" onClick={() => runWithToast(() => approve({ id: b.id }).unwrap(), 'Bill approved')}>Approve</button>
                    <button className="text-[--rust] text-xs font-medium" onClick={() => runWithToast(() => reject(b.id).unwrap(), 'Bill rejected')}>Reject</button>
                  </>}
                  {canApproveBill && b.status === 'approved' && (
                    <button className="text-[--navy] text-xs font-medium" onClick={() => runWithToast(() => markPaid(b.id).unwrap(), 'Marked as paid')}>Mark paid</button>
                  )}
                </Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      )}
    </div>
  );
}

export function LedgerPanel() {
  const { data, isLoading, isError } = useGetContractorLedgerQuery();
  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState message="Could not load contractor ledger." />;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Contracted" value={formatMoney(data.totals.contracted)} />
        <StatCard label="Billed (approved)" value={formatMoney(data.totals.billed)} tone="amber" />
        <StatCard label="Paid" value={formatMoney(data.totals.paid)} tone="green" />
        <StatCard label="Outstanding" value={formatMoney(data.totals.outstanding)} tone="rust" />
      </div>
      {!data.data.length ? <EmptyState title="No contractors yet" /> : (
        <Table>
          <Thead><tr><Th>Contractor</Th><Th>Active WOs</Th><Th>Contracted</Th><Th>Billed</Th><Th>Paid</Th><Th>Outstanding</Th><Th>Pending bills</Th><Th>Rating</Th></tr></Thead>
          <Tbody>
            {data.data.map((r) => (
              <Tr key={r.id}>
                <Td>{r.name}<span className="block text-xs text-[--steel]">{r.trade_type}</span></Td>
                <Td>{r.active_work_orders}</Td>
                <Td>{formatMoney(r.contracted)}</Td>
                <Td>{formatMoney(r.billed)}</Td>
                <Td>{formatMoney(r.paid)}</Td>
                <Td className={r.outstanding > 0 ? 'text-[--rust] font-medium' : ''}>{formatMoney(r.outstanding)}</Td>
                <Td>{r.pending_bills}</Td>
                <Td>{r.average_rating ?? '—'}</Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      )}
    </div>
  );
}
