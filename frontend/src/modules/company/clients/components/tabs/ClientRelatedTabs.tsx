import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  useDeleteClientAddressMutation, useDeleteClientCommunicationMutation, useDeleteClientDocumentMutation,
  useGetClientAddressesQuery, useGetClientCommunicationsQuery, useGetClientDocumentsQuery,
  useLogClientCommunicationMutation, useSaveClientAddressMutation, useUploadClientDocumentMutation,
} from '../../api/clientApi';
import type { AddressType, ClientAddress, ClientOverview, CommChannel } from '../../types/client.types';
import { Badge, Button, EmptyState, ErrorState, Field, Input, LoadingState, Select, StatCard, StatusBadge, Table, Tbody, Td, Textarea, Th, Thead, Tr } from '../../../shared/components/ui';
import { Modal } from '../../../shared/components/ui/modal';
import { formatMoney, humanize } from '../../../shared/utils/format';
import { runWithToast } from '../../../finance/components/shared';
import apiClient from '@/services/apiClient';

const n = (v: unknown) => Number(v ?? 0);
const d = (v?: string | null) => (v ? v.slice(0, 10) : '—');

/* ------------------------------------------------------------------ Overview */

export function OverviewTab({ o, onTab }: { o: ClientOverview; onTab: (k: string) => void }) {
  const k = o.kpis;
  const icon: Record<string, string> = { communication: '💬', invoice: '🧾', payment: '💰', opportunity: '🎯' };
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Projects" value={`${k.active_projects} active / ${k.projects}`} />
        <StatCard label="Open opportunities" value={`${k.open_opportunities} · ${formatMoney(k.open_opportunity_value)}`} tone="amber" />
        <StatCard label="Invoiced / collected" value={`${formatMoney(k.invoiced)} / ${formatMoney(k.collected)}`} tone="green" />
        <StatCard label="Outstanding" value={formatMoney(k.outstanding)} tone={k.overdue_invoices ? 'rust' : 'navy'} delta={k.overdue_invoices ? `${k.overdue_invoices} overdue` : undefined} deltaTone="rust" />
      </div>
      <div className="grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-2">
          <h3 className="font-display text-[15px] font-semibold">Recent activity</h3>
          {!o.timeline.length ? <EmptyState title="No activity yet" hint="Invoices, payments, calls and opportunities appear here." /> : (
            <ul className="bg-white border border-[--line] rounded-lg divide-y divide-[--line]">
              {o.timeline.map((e, i) => (
                <li key={i} className="px-4 py-2.5 flex gap-3 items-start">
                  <span>{icon[e.type] ?? '•'}</span>
                  <div className="min-w-0 flex-1"><p className="text-[13px] font-medium">{e.title}</p><p className="text-xs text-[--steel] truncate">{e.detail}</p></div>
                  <span className="text-xs text-[--steel] whitespace-nowrap">{d(e.at)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="space-y-2">
          <h3 className="font-display text-[15px] font-semibold">At a glance</h3>
          <div className="bg-white border border-[--line] rounded-lg divide-y divide-[--line] text-[13px]">
            {([['contacts', 'Contacts', k.contacts], ['documents', 'Documents', k.documents], ['communication', 'Communications', k.communications], ['boqs', 'BOQs', o.boqs.length], ['invoices', 'Invoices', o.invoices.length]] as const).map(([key, label, count]) => (
              <button key={key} onClick={() => onTab(key)} className="w-full flex justify-between px-4 py-2.5 hover:bg-[--paper]"><span>{label}</span><span className="font-mono text-[--steel]">{count}</span></button>
            ))}
            <div className="flex justify-between px-4 py-2.5"><span>Won value</span><span className="font-mono">{formatMoney(k.won_value)}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- Addresses */

const ADDRESS_TYPES: AddressType[] = ['billing', 'shipping', 'registered', 'site', 'other'];
const blankAddr = { type: 'billing' as AddressType, label: '', line1: '', line2: '', city: '', state: '', pincode: '', country: 'India', gstin: '', is_primary: false };

export function AddressesTab({ clientId, billing, canManage }: { clientId: number; billing: string; canManage: boolean }) {
  const { data, isLoading, isError } = useGetClientAddressesQuery(clientId);
  const [save, saveState] = useSaveClientAddressMutation();
  const [remove] = useDeleteClientAddressMutation();
  const [editing, setEditing] = useState<ClientAddress | 'new' | null>(null);
  const [form, setForm] = useState<Record<string, unknown>>(blankAddr);

  const open = (a: ClientAddress | 'new') => { setForm(a === 'new' ? blankAddr : { ...blankAddr, ...a }); setEditing(a); };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const payload = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v === '' ? null : v]));
    runWithToast(() => save({ clientId, addressId: editing !== 'new' && editing ? editing.id : undefined, data: payload }).unwrap(), 'Address saved', () => setEditing(null));
  };
  const set = (k: string) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-[13.5px] font-semibold">Addresses</h3>
        {canManage && <Button onClick={() => open('new')}>+ Add address</Button>}
      </div>
      <div className="border border-[--line] rounded-lg p-4 bg-white">
        <div className="flex items-center gap-2 mb-1"><Badge tone="navy">Billing (on record)</Badge></div>
        <p className="text-[13px] whitespace-pre-line">{billing || '—'}</p>
      </div>
      {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load addresses." /> : !data?.length ? <EmptyState title="No additional addresses" hint="Add shipping, registered or site addresses." /> : (
        <div className="grid sm:grid-cols-2 gap-3">
          {data.map((a) => (
            <div key={a.id} className="border border-[--line] rounded-lg p-4 bg-white">
              <div className="flex items-center gap-2 mb-1"><Badge tone="neutral">{a.type}</Badge>{a.is_primary && <Badge tone="amber">Primary</Badge>}{a.label && <span className="text-xs text-[--steel]">{a.label}</span>}</div>
              <p className="text-[13px]">{[a.line1, a.line2].filter(Boolean).join(', ')}</p>
              <p className="text-xs text-[--steel]">{[a.city, a.state, a.pincode, a.country].filter(Boolean).join(', ')}</p>
              {a.gstin && <p className="text-xs text-[--steel] mt-1">GSTIN {a.gstin}</p>}
              {canManage && (
                <div className="mt-3 pt-3 border-t border-[--line] flex gap-4 text-xs">
                  <button className="text-[--navy] font-medium" onClick={() => open(a)}>Edit</button>
                  <button className="text-[--rust] font-medium" onClick={() => { if (confirm('Delete this address?')) runWithToast(() => remove({ clientId, addressId: a.id }).unwrap(), 'Address deleted'); }}>Delete</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add address' : 'Edit address'} width="max-w-lg">
        <form onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Type"><Select value={String(form.type)} onChange={set('type')}>{ADDRESS_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</Select></Field>
            <Field label="Label"><Input value={String(form.label ?? '')} onChange={set('label')} placeholder="Head office, Site 2…" /></Field>
          </div>
          <Field label="Address line 1"><Input required value={String(form.line1 ?? '')} onChange={set('line1')} /></Field>
          <Field label="Address line 2"><Input value={String(form.line2 ?? '')} onChange={set('line2')} /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="City"><Input value={String(form.city ?? '')} onChange={set('city')} /></Field>
            <Field label="State"><Input value={String(form.state ?? '')} onChange={set('state')} /></Field>
            <Field label="Pincode"><Input value={String(form.pincode ?? '')} onChange={set('pincode')} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Country"><Input value={String(form.country ?? '')} onChange={set('country')} /></Field>
            <Field label="GSTIN (if different)"><Input value={String(form.gstin ?? '')} onChange={set('gstin')} maxLength={15} /></Field>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!form.is_primary} onChange={(e) => setForm({ ...form, is_primary: e.target.checked })} />Primary address</label>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button type="submit" disabled={saveState.isLoading}>Save</Button></div>
        </form>
      </Modal>
    </div>
  );
}

/* ----------------------------------------------------------------- Documents */

const DOC_TYPES = ['agreement', 'work_order', 'kyc', 'gst_certificate', 'pan', 'drawing', 'invoice', 'other'];
const size = (b: number | null) => (b === null ? '—' : b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

export function DocumentsTab({ clientId, canManage }: { clientId: number; canManage: boolean }) {
  const { data, isLoading, isError } = useGetClientDocumentsQuery(clientId);
  const [upload, uploadState] = useUploadClientDocumentMutation();
  const [remove] = useDeleteClientDocumentMutation();
  const [open, setOpen] = useState(false);
  const [docType, setDocType] = useState('agreement');
  const [desc, setDesc] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append('file', file); form.append('doc_type', docType); if (desc) form.append('description', desc);
    runWithToast(() => upload({ clientId, form }).unwrap(), 'Document uploaded', () => { setOpen(false); setDesc(''); });
  };

  const download = async (id: number, name: string | null) => {
    const res = await apiClient.get(`/crm/clients/${clientId}/documents/${id}/download`, { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a'); a.href = url; a.download = name ?? 'document'; a.click(); URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h3 className="text-[13.5px] font-semibold">Documents</h3>{canManage && <Button onClick={() => setOpen(true)}>+ Upload</Button>}</div>
      {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load documents." /> : !data?.length ? <EmptyState title="No documents" hint="Upload agreements, KYC, GST certificates and more." /> : (
        <Table>
          <Thead><tr><Th>Name</Th><Th>Type</Th><Th>Size</Th><Th>Uploaded</Th><Th>By</Th><Th /></tr></Thead>
          <Tbody>{data.map((x) => (
            <Tr key={x.id}>
              <Td>{x.name}{x.description && <span className="block text-xs text-[--steel]">{x.description}</span>}</Td>
              <Td className="capitalize">{humanize(x.doc_type)}</Td><Td>{size(x.file_size)}</Td><Td>{d(x.created_at)}</Td><Td>{x.uploaded_by ?? '—'}</Td>
              <Td className="space-x-3 whitespace-nowrap text-xs">
                <button className="text-[--navy] font-medium" onClick={() => runWithToast(() => download(x.id, x.file_name), 'Download started')}>Download</button>
                {canManage && <button className="text-[--rust] font-medium" onClick={() => { if (confirm('Delete this document?')) runWithToast(() => remove({ clientId, documentId: x.id }).unwrap(), 'Document deleted'); }}>Delete</button>}
              </Td>
            </Tr>
          ))}</Tbody>
        </Table>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="Upload document">
        <form onSubmit={submit} className="space-y-3">
          <Field label="File (max 20 MB)"><input ref={fileRef} type="file" required className="text-sm" /></Field>
          <Field label="Type"><Select value={docType} onChange={(e) => setDocType(e.target.value)}>{DOC_TYPES.map((t) => <option key={t} value={t}>{humanize(t)}</option>)}</Select></Field>
          <Field label="Description"><Input value={desc} onChange={(e) => setDesc(e.target.value)} /></Field>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={uploadState.isLoading}>Upload</Button></div>
        </form>
      </Modal>
    </div>
  );
}

/* ------------------------------------------------------------- Communication */

const CHANNELS: CommChannel[] = ['call', 'email', 'whatsapp', 'sms', 'meeting', 'site_visit', 'other'];

export function CommunicationTab({ clientId, canManage, openLog, onCloseLog }: { clientId: number; canManage: boolean; openLog: boolean; onCloseLog: () => void }) {
  const { data, isLoading, isError } = useGetClientCommunicationsQuery(clientId);
  const [log, logState] = useLogClientCommunicationMutation();
  const [remove] = useDeleteClientCommunicationMutation();
  const [form, setForm] = useState({ channel: 'call' as CommChannel, direction: 'outbound' as 'inbound' | 'outbound', summary: '', minutes: '' });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    runWithToast(() => log({ clientId, data: { channel: form.channel, direction: form.direction, summary: form.summary, duration_seconds: form.minutes ? Math.round(Number(form.minutes) * 60) : null } }).unwrap(), 'Communication logged', () => { onCloseLog(); setForm({ ...form, summary: '', minutes: '' }); });
  };

  return (
    <div className="space-y-4">
      <h3 className="text-[13.5px] font-semibold">Communication history</h3>
      {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load communications." /> : !data?.length ? <EmptyState title="No communication logged" hint="Log calls, emails, meetings and site visits." /> : (
        <ul className="bg-white border border-[--line] rounded-lg divide-y divide-[--line]">
          {data.map((c) => (
            <li key={c.id} className="px-4 py-3 flex items-start gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap"><Badge tone="navy">{humanize(c.channel)}</Badge><Badge tone={c.direction === 'inbound' ? 'green' : 'amber'}>{c.direction}</Badge>
                  {c.duration_seconds ? <span className="text-xs text-[--steel]">{Math.round(c.duration_seconds / 60)} min</span> : null}</div>
                <p className="text-[13px] mt-1 whitespace-pre-line">{c.summary}</p>
                <p className="text-xs text-[--steel] mt-0.5">{c.logged_by ?? '—'} · {c.logged_at ? new Date(c.logged_at).toLocaleString() : ''}</p>
              </div>
              {canManage && <button className="text-xs text-[--rust]" onClick={() => { if (confirm('Delete this entry?')) runWithToast(() => remove({ clientId, logId: c.id }).unwrap(), 'Entry deleted'); }}>Delete</button>}
            </li>
          ))}
        </ul>
      )}
      <Modal open={openLog} onClose={onCloseLog} title="Log communication">
        <form onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Channel"><Select value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value as CommChannel })}>{CHANNELS.map((c) => <option key={c} value={c}>{humanize(c)}</option>)}</Select></Field>
            <Field label="Direction"><Select value={form.direction} onChange={(e) => setForm({ ...form, direction: e.target.value as 'inbound' | 'outbound' })}><option value="outbound">Outbound</option><option value="inbound">Inbound</option></Select></Field>
          </div>
          <Field label="Summary"><Textarea required rows={4} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} /></Field>
          <Field label="Duration (minutes)"><Input type="number" min="0" step="1" value={form.minutes} onChange={(e) => setForm({ ...form, minutes: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onCloseLog}>Cancel</Button><Button type="submit" disabled={logState.isLoading}>Log</Button></div>
        </form>
      </Modal>
    </div>
  );
}

/* ------------------------------------------------- Opportunities / BOQs / etc */

export function OpportunitiesTab({ o }: { o: ClientOverview }) {
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <h3 className="text-[13.5px] font-semibold">Opportunities ({o.opportunities.length})</h3>
        {!o.opportunities.length ? <EmptyState title="No opportunities" /> : (
          <Table>
            <Thead><tr><Th>No.</Th><Th>Title</Th><Th>Type</Th><Th>Location</Th><Th>Value</Th><Th>Stage</Th><Th>Prob.</Th><Th>Status</Th><Th /></tr></Thead>
            <Tbody>{o.opportunities.map((x) => (
              <Tr key={x.id}><Td>{x.opportunity_number}</Td><Td>{x.title}</Td><Td>{x.project_type ?? '—'}</Td><Td>{x.location ?? '—'}</Td><Td>{formatMoney(n(x.estimated_value))}</Td>
                <Td className="capitalize">{humanize(x.stage)}</Td><Td>{x.probability != null ? `${x.probability}%` : '—'}</Td><Td><StatusBadge status={x.status} /></Td>
                <Td>{x.lead_id && <Link className="text-xs text-[--navy] font-medium" to={`/leads/${x.lead_id}`}>Lead</Link>}</Td></Tr>
            ))}</Tbody>
          </Table>
        )}
      </div>
      <div className="space-y-2">
        <h3 className="text-[13.5px] font-semibold">Proposals ({o.proposals.length})</h3>
        {!o.proposals.length ? <EmptyState title="No proposals" /> : (
          <Table>
            <Thead><tr><Th>Code</Th><Th>Version</Th><Th>Status</Th><Th>Created</Th><Th /></tr></Thead>
            <Tbody>{o.proposals.map((p) => <Tr key={p.id}><Td>{p.proposal_code}</Td><Td>v{p.version}</Td><Td><StatusBadge status={p.status} /></Td><Td>{d(p.created_at)}</Td><Td><Link className="text-xs text-[--navy] font-medium" to={`/leads/${p.lead_id}/proposals`}>Open</Link></Td></Tr>)}</Tbody>
          </Table>
        )}
      </div>
    </div>
  );
}

export function BoqsTab({ o }: { o: ClientOverview }) {
  if (!o.boqs.length) return <EmptyState title="No BOQs yet" hint="BOQs linked to this client's projects or leads appear here, with their estimates." />;
  return (
    <div className="space-y-4">
      {o.boqs.map((b) => (
        <div key={b.id} className="bg-white border border-[--line] rounded-lg p-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2"><span className="font-semibold text-[13.5px]">{b.boq_code}</span><span className="text-xs text-[--steel]">v{b.version}</span><StatusBadge status={b.status} />{b.project && <span className="text-xs text-[--steel]">· {b.project}</span>}</div>
            <div className="flex gap-3 text-xs"><Link className="text-[--navy] font-medium" to={`/boqs/${b.id}`}>Open BOQ</Link><Link className="text-[--navy] font-medium" to={`/boqs/${b.id}/estimate`}>Estimates</Link></div>
          </div>
          {b.estimates.length > 0 && (
            <div className="mt-3"><Table>
              <Thead><tr><Th>Estimate</Th><Th>Version</Th><Th>Status</Th><Th>Total cost</Th><Th>Selling price</Th><Th>Margin</Th><Th /></tr></Thead>
              <Tbody>{b.estimates.map((e) => {
                const margin = n(e.selling_price) > 0 ? Math.round(((n(e.selling_price) - n(e.total_cost)) / n(e.selling_price)) * 1000) / 10 : null;
                return <Tr key={e.id}><Td>{e.estimate_number}</Td><Td>v{e.version}</Td><Td><StatusBadge status={e.status} /></Td><Td>{formatMoney(n(e.total_cost))}</Td><Td>{formatMoney(n(e.selling_price))}</Td><Td>{margin !== null ? `${margin}%` : '—'}</Td><Td><Link className="text-xs text-[--navy] font-medium" to={`/estimates/${e.id}`}>Open</Link></Td></Tr>;
              })}</Tbody>
            </Table></div>
          )}
        </div>
      ))}
    </div>
  );
}

export function ProjectsTab({ o }: { o: ClientOverview }) {
  if (!o.projects.length) return <EmptyState title="No projects yet" hint="Projects created for this client appear here." />;
  return (
    <Table>
      <Thead><tr><Th>Code</Th><Th>Project</Th><Th>Site</Th><Th>Start</Th><Th>End</Th><Th>Status</Th><Th /></tr></Thead>
      <Tbody>{o.projects.map((p) => (
        <Tr key={p.id}><Td>{p.project_code}</Td><Td>{p.name}</Td><Td className="max-w-[200px] truncate">{p.site_address ?? '—'}</Td><Td>{d(p.start_date)}</Td><Td>{d(p.end_date)}</Td><Td><StatusBadge status={p.status} /></Td>
          <Td className="space-x-3 text-xs whitespace-nowrap"><Link className="text-[--navy] font-medium" to="/projects">Projects</Link><Link className="text-[--navy] font-medium" to={`/projects/${p.id}/documents`}>Documents</Link></Td></Tr>
      ))}</Tbody>
    </Table>
  );
}

export function InvoicesTab({ o }: { o: ClientOverview }) {
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <h3 className="text-[13.5px] font-semibold">Invoices ({o.invoices.length})</h3>
        {!o.invoices.length ? <EmptyState title="No invoices" /> : (
          <Table>
            <Thead><tr><Th>Invoice</Th><Th>Project</Th><Th>Date</Th><Th>Due</Th><Th>Amount</Th><Th>Paid</Th><Th>Balance</Th><Th>Status</Th></tr></Thead>
            <Tbody>{o.invoices.map((i) => (
              <Tr key={i.id}><Td>{i.invoice_number}</Td><Td>{i.project ?? '—'}</Td><Td>{d(i.invoice_date)}</Td><Td className={i.overdue ? 'text-[--rust] font-medium' : ''}>{d(i.due_date)}</Td>
                <Td>{formatMoney(n(i.amount))}</Td><Td>{formatMoney(i.paid)}</Td><Td>{formatMoney(i.balance)}</Td><Td><StatusBadge status={i.overdue && i.status !== 'overdue' ? 'overdue' : i.status} /></Td></Tr>
            ))}</Tbody>
          </Table>
        )}
      </div>
      <div className="space-y-2">
        <h3 className="text-[13.5px] font-semibold">Payments received ({o.payments.length})</h3>
        {!o.payments.length ? <EmptyState title="No payments yet" /> : (
          <Table>
            <Thead><tr><Th>Date</Th><Th>Invoice</Th><Th>Amount</Th><Th>Mode</Th><Th>Reference</Th></tr></Thead>
            <Tbody>{o.payments.map((p) => <Tr key={p.id}><Td>{d(p.received_date)}</Td><Td>{p.invoice_number}</Td><Td>{formatMoney(n(p.amount))}</Td><Td className="capitalize">{humanize(p.mode)}</Td><Td>{p.reference_no ?? '—'}</Td></Tr>)}</Tbody>
          </Table>
        )}
      </div>
    </div>
  );
}
