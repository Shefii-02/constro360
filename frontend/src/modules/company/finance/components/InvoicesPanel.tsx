import { useState, type FormEvent } from 'react';
import { toast } from 'react-toastify';
import { useCreateTaxInvoiceMutation, useGetInvoiceQuery, useGetInvoicesQuery, useRecordPaymentMutation, useSendInvoiceMutation } from '../api/financeApi';
import type { InvoiceItem, InvoiceStatus, PaymentMode } from '../types/finance.types';
import { Button, EmptyState, ErrorState, Field, Input, LoadingState, Select, StatusBadge, Table, Tbody, Td, Textarea, Th, Thead, Tr } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { ProjectSelect } from '../../shared/components/ProjectSelect';
import { formatMoney, formatQty, humanize, today } from '../../shared/utils/format';
import { rtkErrorMessage } from '../../shared/utils/rtkError';
import { useFinancePermissions } from '../hooks/useFinancePermissions';
import { ClientSelect, num, runWithToast } from './shared';

const GST_RATES = [0, 5, 12, 18, 28];
const blankItem = (): InvoiceItem => ({ description: '', hsn_sac: '995411', quantity: 1, unit: '', rate: 0, gst_rate: 18 });

function NewInvoiceModal({ open, onClose, projectId }: { open: boolean; onClose: () => void; projectId?: number }) {
  const [create, { isLoading }] = useCreateTaxInvoiceMutation();
  const [head, setHead] = useState({ project_id: projectId, client_id: undefined as number | undefined, invoice_date: today(), due_date: '', retention_amount: 0, exempt: false, notes: '' });
  const [items, setItems] = useState<InvoiceItem[]>([blankItem()]);
  const setItem = (i: number, patch: Partial<InvoiceItem>) => setItems(items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));

  const taxable = items.reduce((s, i) => s + i.quantity * i.rate, 0);
  const tax = head.exempt ? 0 : items.reduce((s, i) => s + (i.quantity * i.rate * i.gst_rate) / 100, 0);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!head.project_id || !head.client_id) return toast.error('Choose the project and client.');
    try {
      const { data } = await create({
        project_id: head.project_id,
        client_id: head.client_id,
        invoice_date: head.invoice_date,
        due_date: head.due_date || undefined,
        retention_amount: head.retention_amount || undefined,
        exempt: head.exempt || undefined,
        notes: head.notes || undefined,
        items: items.filter((i) => i.description && i.quantity > 0),
      }).unwrap();
      toast.success(`${data.invoice_number} created (${humanize(data.supply_type)})`);
      setItems([blankItem()]);
      onClose();
    } catch (err) {
      toast.error(rtkErrorMessage(err));
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="New GST tax invoice" width="max-w-4xl">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-4 gap-3">
          <div className="col-span-2"><Field label="Project"><ProjectSelect required value={head.project_id} onChange={(id) => setHead({ ...head, project_id: id })} /></Field></div>
          <div className="col-span-2"><Field label="Bill to (client)"><ClientSelect value={head.client_id} onChange={(id) => setHead({ ...head, client_id: id })} /></Field></div>
          <Field label="Invoice date"><Input type="date" required value={head.invoice_date} onChange={(e) => setHead({ ...head, invoice_date: e.target.value })} /></Field>
          <Field label="Due date"><Input type="date" min={head.invoice_date} value={head.due_date} onChange={(e) => setHead({ ...head, due_date: e.target.value })} /></Field>
          <Field label="Retention held"><Input type="number" min={0} step="0.01" value={head.retention_amount || ''} onChange={(e) => setHead({ ...head, retention_amount: Number(e.target.value) })} /></Field>
          <label className="flex items-center gap-2 text-sm mt-6"><input type="checkbox" checked={head.exempt} onChange={(e) => setHead({ ...head, exempt: e.target.checked })} /> GST exempt</label>
        </div>

        <div className="space-y-2">
          <div className="grid grid-cols-12 gap-2 text-xs font-semibold uppercase tracking-wide text-[--steel]">
            <span className="col-span-4">Description</span><span className="col-span-2">HSN/SAC</span><span>Qty</span><span>Unit</span><span className="col-span-2">Rate</span><span>GST %</span>
          </div>
          {items.map((it, i) => (
            <div key={i} className="grid grid-cols-12 gap-2 items-center">
              <div className="col-span-4"><Input required placeholder="e.g. RA Bill 2 — slab works" value={it.description} onChange={(e) => setItem(i, { description: e.target.value })} /></div>
              <div className="col-span-2"><Input value={it.hsn_sac ?? ''} onChange={(e) => setItem(i, { hsn_sac: e.target.value })} /></div>
              <Input type="number" step="0.001" min={0} value={it.quantity || ''} onChange={(e) => setItem(i, { quantity: Number(e.target.value) })} />
              <Input value={it.unit ?? ''} onChange={(e) => setItem(i, { unit: e.target.value })} />
              <div className="col-span-2"><Input type="number" step="0.01" min={0} value={it.rate || ''} onChange={(e) => setItem(i, { rate: Number(e.target.value) })} /></div>
              <div className="flex gap-1">
                <Select value={it.gst_rate} disabled={head.exempt} onChange={(e) => setItem(i, { gst_rate: Number(e.target.value) })}>
                  {GST_RATES.map((r) => <option key={r} value={r}>{r}</option>)}
                </Select>
                <Button type="button" variant="danger" disabled={items.length === 1} onClick={() => setItems(items.filter((_, idx) => idx !== i))}>×</Button>
              </div>
            </div>
          ))}
          <Button type="button" variant="ghost" onClick={() => setItems([...items, blankItem()])}>+ Add line</Button>
        </div>

        <div className="flex justify-end">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
            <dt className="text-[--steel]">Taxable value</dt><dd className="text-right font-mono">{formatMoney(taxable)}</dd>
            <dt className="text-[--steel]">GST (CGST+SGST or IGST)</dt><dd className="text-right font-mono">{formatMoney(tax)}</dd>
            <dt className="text-[--steel]">Less retention</dt><dd className="text-right font-mono">−{formatMoney(head.retention_amount)}</dd>
            <dt className="font-semibold">Invoice total</dt><dd className="text-right font-mono font-semibold">{formatMoney(taxable + tax - head.retention_amount)}</dd>
          </dl>
        </div>
        <p className="text-xs text-[--steel]">Intra-state vs inter-state is decided from the client's GSTIN state code, so CGST/SGST or IGST is split on save.</p>
        <Field label="Notes / bank details"><Textarea rows={2} value={head.notes} onChange={(e) => setHead({ ...head, notes: e.target.value })} /></Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={isLoading}>Create invoice</Button>
        </div>
      </form>
    </Modal>
  );
}

function InvoiceDetail({ id, onClose }: { id: number; onClose: () => void }) {
  const perms = useFinancePermissions();
  const { data, isLoading } = useGetInvoiceQuery(id);
  const [send, sendState] = useSendInvoiceMutation();
  const [pay, payState] = useRecordPaymentMutation();
  const [payment, setPayment] = useState({ amount: 0, received_date: today(), mode: 'bank_transfer' as PaymentMode, reference_no: '' });
  const inv = data?.data;

  return (
    <Modal open onClose={onClose} title={inv ? `Tax invoice ${inv.invoice_number}` : 'Invoice'} width="max-w-4xl">
      {isLoading || !inv ? <LoadingState /> : (
        <div className="space-y-5 text-sm">
          <div className="print-area space-y-4">
            <div className="flex justify-between gap-4">
              <div>
                <p className="text-[--steel] text-xs uppercase tracking-wide">Bill to</p>
                <p className="font-medium">{inv.client?.name}</p>
                {inv.client_gstin && <p className="font-mono text-xs">GSTIN {inv.client_gstin}</p>}
                <p className="text-[--steel]">Project: {inv.project?.name}</p>
              </div>
              <div className="text-right">
                <p className="font-mono">{inv.invoice_number}</p>
                <p>Date: {inv.invoice_date ?? '—'} · Due: {inv.due_date ?? '—'}</p>
                <p><span className="capitalize">{humanize(inv.supply_type)}</span>{inv.place_of_supply ? ` · Place of supply ${inv.place_of_supply}` : ''}</p>
                <StatusBadge status={inv.status} />
              </div>
            </div>
            {!!inv.items?.length && (
              <Table>
                <Thead><tr><Th>#</Th><Th>Description</Th><Th>HSN/SAC</Th><Th>Qty</Th><Th>Rate</Th><Th>Taxable</Th><Th>GST</Th></tr></Thead>
                <Tbody>
                  {inv.items.map((it, i) => (
                    <Tr key={it.id ?? i}>
                      <Td>{i + 1}</Td><Td>{it.description}</Td><Td className="font-mono">{it.hsn_sac ?? '—'}</Td>
                      <Td>{formatQty(it.quantity)} {it.unit}</Td><Td>{formatMoney(it.rate)}</Td>
                      <Td>{formatMoney(it.taxable_amount)}</Td><Td>{it.gst_rate}% · {formatMoney(it.tax_amount)}</Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            )}
            <dl className="ml-auto w-72 grid grid-cols-2 gap-y-1">
              <dt className="text-[--steel]">Taxable value</dt><dd className="text-right font-mono">{formatMoney(num(inv.subtotal))}</dd>
              {num(inv.cgst) > 0 && <><dt className="text-[--steel]">CGST</dt><dd className="text-right font-mono">{formatMoney(num(inv.cgst))}</dd></>}
              {num(inv.sgst) > 0 && <><dt className="text-[--steel]">SGST</dt><dd className="text-right font-mono">{formatMoney(num(inv.sgst))}</dd></>}
              {num(inv.igst) > 0 && <><dt className="text-[--steel]">IGST</dt><dd className="text-right font-mono">{formatMoney(num(inv.igst))}</dd></>}
              {num(inv.retention_amount) > 0 && <><dt className="text-[--steel]">Less retention</dt><dd className="text-right font-mono">−{formatMoney(num(inv.retention_amount))}</dd></>}
              <dt className="font-semibold">Total</dt><dd className="text-right font-mono font-semibold">{formatMoney(num(inv.amount))}</dd>
              <dt className="text-[--steel]">Received</dt><dd className="text-right font-mono">{formatMoney(inv.total_paid)}</dd>
              <dt className="font-semibold">Balance due</dt><dd className="text-right font-mono font-semibold">{formatMoney(inv.balance_due)}</dd>
            </dl>
            {inv.notes && <p className="whitespace-pre-wrap text-[--steel]">{inv.notes}</p>}
          </div>

          {!!inv.payments?.length && (
            <div>
              <p className="font-medium mb-2">Payments received</p>
              <ul className="divide-y divide-[--line] border border-[--line] rounded-lg">
                {inv.payments.map((p) => (
                  <li key={p.id} className="px-3 py-2 flex justify-between">
                    <span>{p.received_date} · {humanize(p.mode)}{p.reference_no ? ` · ${p.reference_no}` : ''}</span>
                    <span className="font-mono">{formatMoney(num(p.amount))}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-end justify-end gap-2 border-t border-[--line] pt-4">
            <Button variant="secondary" onClick={() => window.print()}>Print</Button>
            {inv.status === 'draft' && perms.canSendInvoice && (
              <Button disabled={sendState.isLoading} onClick={() => runWithToast(() => send(inv.id).unwrap(), 'Invoice marked as sent')}>Mark as sent</Button>
            )}
            {inv.status !== 'draft' && inv.balance_due > 0 && perms.canRecordPayment && (
              <>
                <div className="w-32"><Input type="number" step="0.01" min={0.01} max={inv.balance_due} placeholder="Amount" value={payment.amount || ''} onChange={(e) => setPayment({ ...payment, amount: Number(e.target.value) })} /></div>
                <div className="w-40"><Input type="date" value={payment.received_date} onChange={(e) => setPayment({ ...payment, received_date: e.target.value })} /></div>
                <div className="w-36">
                  <Select value={payment.mode} onChange={(e) => setPayment({ ...payment, mode: e.target.value as PaymentMode })}>
                    {['bank_transfer', 'upi', 'cheque', 'cash', 'other'].map((m) => <option key={m} value={m}>{humanize(m)}</option>)}
                  </Select>
                </div>
                <div className="w-36"><Input placeholder="UTR / cheque no." value={payment.reference_no} onChange={(e) => setPayment({ ...payment, reference_no: e.target.value })} /></div>
                <Button
                  disabled={!payment.amount || payState.isLoading}
                  onClick={() => runWithToast(
                    () => pay({ invoiceId: inv.id, payload: { ...payment, reference_no: payment.reference_no || undefined } }).unwrap(),
                    'Payment recorded',
                    () => setPayment({ ...payment, amount: 0, reference_no: '' }),
                  )}
                >
                  Record payment
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

export function InvoicesPanel({ projectId }: { projectId?: number }) {
  const { canCreateInvoice } = useFinancePermissions();
  const [status, setStatus] = useState<InvoiceStatus | ''>('');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const { data, isLoading, isError } = useGetInvoicesQuery({ project_id: projectId, status, search: search || undefined });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-2">
        <div className="flex gap-2">
          <Input placeholder="Invoice no…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Select value={status} onChange={(e) => setStatus(e.target.value as InvoiceStatus | '')}>
            <option value="">All statuses</option>
            {['draft', 'sent', 'partially_paid', 'paid', 'overdue'].map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
          </Select>
        </div>
        {canCreateInvoice && <Button onClick={() => setOpen(true)}>+ New GST invoice</Button>}
      </div>
      {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load invoices." /> : !data?.data.length ? (
        <EmptyState title="No invoices" hint="Raise RA bills and tax invoices to your clients." />
      ) : (
        <Table>
          <Thead><tr><Th>Invoice</Th><Th>Date</Th><Th>Client</Th><Th>Project</Th><Th>Total</Th><Th>Balance</Th><Th>Due</Th><Th>Status</Th></tr></Thead>
          <Tbody>
            {data.data.map((i) => (
              <Tr key={i.id} onClick={() => setSelected(i.id)}>
                <Td className="font-mono">{i.invoice_number}</Td>
                <Td>{i.invoice_date ?? '—'}</Td>
                <Td>{i.client?.name ?? '—'}</Td>
                <Td>{i.project?.name ?? i.project_id}</Td>
                <Td>{formatMoney(num(i.amount))}</Td>
                <Td>{formatMoney(i.balance_due)}</Td>
                <Td>{i.due_date ?? '—'}</Td>
                <Td><StatusBadge status={i.status} /></Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      )}
      <NewInvoiceModal open={open} onClose={() => setOpen(false)} projectId={projectId} />
      {selected && <InvoiceDetail key={selected} id={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
