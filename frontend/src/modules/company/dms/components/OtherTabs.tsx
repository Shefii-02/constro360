import { useState, type FormEvent } from 'react';
import {
  useDeleteContractMutation, useGetContractQuery, useGetContractsQuery, useGetContractSummaryQuery, useGetDmsDashboardQuery, useGetDmsMetaQuery, useGetDocumentsQuery, useGetReviewsQuery, useSaveContractMutation,
} from '../api/dmsApi';
import type { ContractRow } from '../types/dms.types';
import { DocumentDrawer, statusTone } from './DocumentDrawer';
import { Badge, Button, EmptyState, ErrorState, Field, Input, LoadingState, Select, Table, Tbody, Td, Textarea, Th, Thead, Tr } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { ChartCard, HBarChart, KpiTile, NoData, SERIES } from '../../shared/components/charts/charts';
import { formatMoney, humanize } from '../../shared/utils/format';
import { runWithToast } from '../../finance/components/shared';
import { downloadDocument } from '../lib/fileActions';

/* ------------------------------------------------------------- dashboard */
export function DmsDashboardTab({ projectId, onTab }: { projectId?: number; onTab: (k: string) => void }) {
  const { data, isLoading, isError } = useGetDmsDashboardQuery({ project_id: projectId });
  const [openId, setOpenId] = useState<number | null>(null);
  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState message="Could not load the dashboard." />;
  const d = data.data; const t = d.totals;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-3">
        <KpiTile label="Documents" value={t.documents} sub={`${t.storage_mb} MB`} /><KpiTile label="Drawings" value={t.drawings} /><KpiTile label="In review" value={t.in_review} tone={t.in_review ? 'warning' : 'good'} />
        <KpiTile label="Awaiting my signature" value={t.awaiting_my_signature} tone={t.awaiting_my_signature ? 'critical' : 'good'} /><KpiTile label="Expiring ≤ 60 d" value={t.expiring_docs} tone={t.expiring_docs ? 'warning' : 'good'} />
        <KpiTile label="Active contracts" value={t.contracts_active} /><KpiTile label="Contracts expiring" value={t.contracts_expiring} tone={t.contracts_expiring ? 'warning' : 'good'} />
      </div>
      <div className="grid lg:grid-cols-3 gap-4">
        <ChartCard title="Documents by category" table={{ columns: ['Category', 'Count'], rows: d.by_category.map((c) => [c.label, c.count]) }}>{d.by_category.length ? <HBarChart data={d.by_category} labelKey="label" valueKey="count" name="Documents" color={SERIES[0]} /> : <NoData />}</ChartCard>
        <div className="space-y-2"><h3 className="font-display text-[15px] font-semibold">Recently added</h3>{!d.recent.length ? <EmptyState title="Nothing yet" /> : <ul className="bg-white border border-[--line] rounded-lg divide-y divide-[--line]">{d.recent.map((x) => <li key={x.id}><button className="w-full text-left px-3 py-2 text-[13px] hover:bg-[--paper]" onClick={() => setOpenId(x.id)}>{x.title}<span className="block text-xs text-[--steel]">{x.category_label} · {x.uploader} · {x.uploaded_at.slice(0, 10)}</span></button></li>)}</ul>}</div>
        <div className="space-y-2"><h3 className="font-display text-[15px] font-semibold">Expiring soon</h3>{!d.expiring.length ? <EmptyState title="Nothing expiring" /> : <ul className="bg-white border border-[--line] rounded-lg divide-y divide-[--line]">{d.expiring.map((x) => <li key={x.id}><button className="w-full text-left px-3 py-2 text-[13px] hover:bg-[--paper]" onClick={() => setOpenId(x.id)}>{x.title}<span className={`block text-xs ${x.expires_in_days !== null && x.expires_in_days < 0 ? 'text-[--rust]' : 'text-[--amber-dark]'}`}>{x.expires_in_days !== null && x.expires_in_days < 0 ? `expired ${-x.expires_in_days} d ago` : `in ${x.expires_in_days} d`} · {x.expires_on?.slice(0, 10)}</span></button></li>)}</ul>}</div>
      </div>
      <div className="space-y-2"><div className="flex justify-between"><h3 className="font-display text-[15px] font-semibold">Recent activity</h3>{t.awaiting_my_signature > 0 && <button className="text-xs text-[--navy] font-medium" onClick={() => onTab('reviews')}>Open my reviews →</button>}</div>
        <ul className="bg-white border border-[--line] rounded-lg divide-y divide-[--line]">{d.activity.map((a, i) => <li key={i} className="px-3 py-2 text-[13px]"><b>{a.user ?? 'System'}</b> {humanize(a.action)} {a.title && <span className="text-[--navy]">{a.title}</span>}<span className="text-xs text-[--steel] ml-2">{a.at.slice(0, 16).replace('T', ' ')}</span></li>)}</ul></div>
      <DocumentDrawer id={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}

/* ------------------------------------------------------- drawing register */
export function DrawingRegisterTab({ projectId }: { projectId?: number }) {
  const [discipline, setDiscipline] = useState('');
  const [search, setSearch] = useState('');
  const { data: meta } = useGetDmsMetaQuery();
  const { data, isLoading } = useGetDocumentsQuery({ project_id: projectId, category: 'drawing', discipline, search, sort: 'number', per_page: 100 });
  const [openId, setOpenId] = useState<number | null>(null);
  const csv = () => {
    const rows = [['Number', 'Title', 'Discipline', 'Revision', 'Version', 'Status', 'Project', 'Updated'], ...(data?.data ?? []).map((d) => [d.doc_number ?? '', d.title, d.discipline ?? '', d.revision ?? '', String(d.version), d.status, d.project ?? '', d.updated_at.slice(0, 10)])];
    const blob = new Blob([rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'drawing-register.csv'; a.click();
  };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 items-center"><div className="w-56"><Input placeholder="Search number / title…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <Select value={discipline} onChange={(e) => setDiscipline(e.target.value)}><option value="">All disciplines</option>{meta?.data.disciplines.map((x) => <option key={x} value={x}>{x}</option>)}</Select>
        <Button className="ml-auto" variant="secondary" onClick={csv}>Export CSV</Button></div>
      {isLoading ? <LoadingState /> : !data?.data.length ? <EmptyState title="No drawings" hint="Upload with category “Drawing”." /> : (
        <Table><Thead><tr><Th>Drawing no.</Th><Th>Title</Th><Th>Discipline</Th><Th>Rev</Th><Th>Ver.</Th><Th>Status</Th><Th>Updated</Th><Th /></tr></Thead>
          <Tbody>{data.data.map((d) => <Tr key={d.id}><Td className="font-mono">{d.doc_number ?? '—'}</Td><Td><button className="font-medium text-[--navy] hover:underline text-left" onClick={() => setOpenId(d.id)}>{d.title}</button></Td><Td className="capitalize">{d.discipline ?? '—'}</Td><Td>{d.revision ?? '—'}</Td><Td>v{d.version}</Td>
            <Td><Badge tone={statusTone[d.status]}>{humanize(d.status)}</Badge></Td><Td>{d.updated_at.slice(0, 10)}</Td><Td><button className="text-xs text-[--navy] font-medium" onClick={() => runWithToast(() => downloadDocument(d.id, d.file_name), 'Download started')}>Download</button></Td></Tr>)}</Tbody></Table>
      )}
      <DocumentDrawer id={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}

/* ---------------------------------------------------------------- reviews */
export function ReviewsTab() {
  const [scope, setScope] = useState<'mine' | 'requested'>('mine');
  const { data, isLoading } = useGetReviewsQuery(scope);
  const [openId, setOpenId] = useState<number | null>(null);
  return (
    <div className="space-y-3">
      <div className="inline-flex rounded-lg border border-[--line] overflow-hidden text-xs">{([['mine', 'Waiting for my signature'], ['requested', 'Requested by me']] as const).map(([k, l]) => <button key={k} onClick={() => setScope(k)} className={`px-3 py-2 ${scope === k ? 'bg-[--navy] text-white' : 'bg-white text-[--steel]'}`}>{l}</button>)}</div>
      {isLoading ? <LoadingState /> : !data?.data.length ? <EmptyState title={scope === 'mine' ? 'Nothing waiting for you 🎉' : 'No review requests'} /> : (
        <Table><Thead><tr><Th>Document</Th><Th>{scope === 'mine' ? 'Requested by' : 'Reviewer'}</Th><Th>Due</Th><Th>Status</Th><Th /></tr></Thead>
          <Tbody>{data.data.map((r) => <Tr key={r.id}><Td><button className="font-medium text-[--navy] hover:underline text-left" onClick={() => setOpenId(r.document_id)}>{r.title}</button><span className="block text-xs text-[--steel]">{[r.doc_number, r.revision ? `Rev ${r.revision}` : null, `v${r.version}`].filter(Boolean).join(' · ')}</span></Td>
            <Td>{scope === 'mine' ? r.requested_by_name : r.approver}</Td><Td className={r.overdue ? 'text-[--rust] font-medium' : ''}>{r.due_date?.slice(0, 10) ?? '—'}</Td><Td><Badge tone={r.status === 'approved' ? 'green' : r.status === 'rejected' ? 'rust' : 'amber'}>{r.status}</Badge></Td>
            <Td><button className="text-xs text-[--navy] font-medium" onClick={() => setOpenId(r.document_id)}>{r.status === 'pending' && scope === 'mine' ? 'Review & sign' : 'Open'}</button></Td></Tr>)}</Tbody></Table>
      )}
      <DocumentDrawer id={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}

/* -------------------------------------------------------------- contracts */
const cTone = { active: 'green', draft: 'neutral', expired: 'rust', terminated: 'rust', completed: 'navy' } as const;
export function ContractsTab({ projectId }: { projectId?: number }) {
  const [f, setF] = useState({ status: '', type: '', search: '' });
  const [page, setPage] = useState(1);
  const sum = useGetContractSummaryQuery();
  const { data, isLoading } = useGetContractsQuery({ project_id: projectId, status: f.status, type: f.type, search: f.search, page });
  const [edit, setEdit] = useState<ContractRow | 'new' | null>(null);
  const [view, setView] = useState<number | null>(null);
  const [del] = useDeleteContractMutation();
  const s = sum.data?.data;
  return (
    <div className="space-y-4">
      {s && <div className="grid grid-cols-2 lg:grid-cols-5 gap-3"><KpiTile label="Contracts" value={s.total} /><KpiTile label="Active" value={s.active} tone="good" sub={formatMoney(s.active_value)} /><KpiTile label="Expiring ≤ 30 d" value={s.expiring_30} tone={s.expiring_30 ? 'warning' : 'good'} /><KpiTile label="Expiring ≤ 90 d" value={s.expiring_90} /><KpiTile label="Expired" value={s.expired} tone={s.expired ? 'critical' : 'good'} /></div>}
      <div className="flex flex-wrap gap-2 items-center"><div className="w-56"><Input placeholder="Search number, title, party…" value={f.search} onChange={(e) => { setF({ ...f, search: e.target.value }); setPage(1); }} /></div>
        <Select value={f.status} onChange={(e) => { setF({ ...f, status: e.target.value }); setPage(1); }}><option value="">Any status</option><option value="active">Active</option><option value="expiring">Expiring ≤ 60 d</option><option value="expired">Expired</option><option value="draft">Draft</option><option value="terminated">Terminated</option><option value="completed">Completed</option></Select>
        <Select value={f.type} onChange={(e) => { setF({ ...f, type: e.target.value }); setPage(1); }}><option value="">All types</option>{['client', 'vendor', 'contractor', 'subcontract', 'nda', 'employment', 'other'].map((t) => <option key={t} value={t}>{humanize(t)}</option>)}</Select>
        <Button className="ml-auto" onClick={() => setEdit('new')}>+ New contract</Button></div>
      {isLoading ? <LoadingState /> : !data?.data.length ? <EmptyState title="No contracts" /> : (<>
        <Table><Thead><tr><Th>Contract</Th><Th>Party</Th><Th>Type</Th><Th>Value</Th><Th>Term</Th><Th>Status</Th><Th /></tr></Thead>
          <Tbody>{data.data.map((c) => <Tr key={c.id}><Td><button className="font-medium text-[--navy] hover:underline text-left" onClick={() => setView(c.id)}>{c.title}</button><span className="block text-xs text-[--steel]">{c.contract_number}{c.project ? ` · ${c.project}` : ''}</span></Td><Td>{c.party ?? '—'}</Td><Td className="capitalize">{humanize(c.contract_type)}</Td><Td>{c.value !== null ? formatMoney(c.value) : '—'}</Td>
            <Td className="text-xs">{c.start_date?.slice(0, 10) ?? '—'} → {c.end_date?.slice(0, 10) ?? 'open'}{c.needs_notice && <span className="block text-[--amber-dark] font-medium">⚠ {c.days_to_expiry} d left — notice due</span>}</Td>
            <Td><Badge tone={cTone[c.status]}>{c.status}</Badge></Td><Td className="space-x-3 text-xs whitespace-nowrap"><button className="text-[--navy] font-medium" onClick={() => setEdit(c)}>Edit</button><button className="text-[--rust] font-medium" onClick={() => { if (confirm('Delete this contract?')) runWithToast(() => del(c.id).unwrap(), 'Contract deleted'); }}>Delete</button></Td></Tr>)}</Tbody></Table>
        {data.meta.last_page > 1 && <div className="flex justify-between text-xs text-[--steel]"><span>Page {data.meta.current_page} of {data.meta.last_page}</span><div className="flex gap-2"><Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button><Button variant="secondary" disabled={page >= data.meta.last_page} onClick={() => setPage(page + 1)}>Next</Button></div></div>}</>)}
      {edit !== null && <ContractModal c={edit === 'new' ? undefined : edit} projectId={projectId} onClose={() => setEdit(null)} />}
      {view !== null && <ContractView id={view} onClose={() => setView(null)} />}
    </div>
  );
}

function ContractView({ id, onClose }: { id: number; onClose: () => void }) {
  const { data } = useGetContractQuery(id);
  const [openDoc, setOpenDoc] = useState<number | null>(null);
  const c = data?.data;
  return (
    <Modal open onClose={onClose} title={c ? `${c.contract_number} — ${c.title}` : 'Contract'} width="max-w-2xl">
      {!c ? <LoadingState /> : <div className="space-y-3 text-[13px]">
        <div className="flex gap-2"><Badge tone={cTone[c.status]}>{c.status}</Badge><Badge tone="navy">{humanize(c.contract_type)}</Badge></div>
        <dl className="grid grid-cols-2 gap-y-1.5"><dt className="text-[--steel]">Party</dt><dd>{c.party ?? '—'}</dd><dt className="text-[--steel]">Project</dt><dd>{c.project ?? '—'}</dd><dt className="text-[--steel]">Value</dt><dd>{c.value !== null ? formatMoney(c.value) : '—'}</dd>
          <dt className="text-[--steel]">Term</dt><dd>{c.start_date?.slice(0, 10) ?? '—'} → {c.end_date?.slice(0, 10) ?? 'open-ended'}</dd><dt className="text-[--steel]">Signed on</dt><dd>{c.signed_on?.slice(0, 10) ?? '—'}</dd><dt className="text-[--steel]">Renewal</dt><dd>{c.renewal_date?.slice(0, 10) ?? '—'}</dd><dt className="text-[--steel]">Notice period</dt><dd>{c.notice_days} days</dd></dl>
        {c.terms && <p className="bg-[--paper] rounded-lg px-3 py-2 whitespace-pre-line">{c.terms}</p>}
        {c.document ? <Button variant="secondary" onClick={() => setOpenDoc(c.document!.id)}>📄 Open signed copy — {c.document.file_name}</Button> : <p className="text-xs text-[--steel]">No document attached. Edit the contract to upload one.</p>}
        <ul className="text-xs text-[--steel] space-y-0.5">{c.activity.map((a, i) => <li key={i}>{a.at.slice(0, 16).replace('T', ' ')} · {a.user} · {humanize(a.action)} {a.details}</li>)}</ul>
        <DocumentDrawer id={openDoc} onClose={() => setOpenDoc(null)} />
      </div>}
    </Modal>
  );
}

function ContractModal({ c, projectId, onClose }: { c?: ContractRow; projectId?: number; onClose: () => void }) {
  const { data: meta } = useGetDmsMetaQuery();
  const [save, st] = useSaveContractMutation();
  const [f, setF] = useState({ title: c?.title ?? '', contract_type: c?.contract_type ?? 'client', party_type: c?.party_type ?? 'client', party_id: String(c?.party_id ?? ''), party_name: c?.party_name ?? '', project_id: String(c?.project_id ?? projectId ?? ''),
    status: c?.stored_status ?? 'draft', value: String(c?.value ?? ''), start_date: c?.start_date?.slice(0, 10) ?? '', end_date: c?.end_date?.slice(0, 10) ?? '', signed_on: c?.signed_on?.slice(0, 10) ?? '', renewal_date: c?.renewal_date?.slice(0, 10) ?? '', notice_days: String(c?.notice_days ?? 30), terms: '' });
  const [file, setFile] = useState<File | null>(null);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const parties = f.party_type === 'client' ? meta?.data.clients : f.party_type === 'vendor' ? meta?.data.vendors : f.party_type === 'contractor' ? meta?.data.contractors : [];
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(f).forEach(([k, v]) => { if (v !== '') fd.append(k, v); });
    if (file) fd.append('file', file);
    runWithToast(() => save({ id: c?.id, form: fd }).unwrap(), 'Contract saved', onClose);
  };
  return (
    <Modal open onClose={onClose} title={c ? `Edit ${c.contract_number}` : 'New contract'} width="max-w-2xl">
      <form onSubmit={submit} className="space-y-3">
        <Field label="Title"><Input required value={f.title} onChange={set('title')} /></Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Type"><Select value={f.contract_type} onChange={set('contract_type')}>{['client', 'vendor', 'contractor', 'subcontract', 'nda', 'employment', 'other'].map((t) => <option key={t} value={t}>{humanize(t)}</option>)}</Select></Field>
          <Field label="Party is a"><Select value={f.party_type} onChange={(e) => setF({ ...f, party_type: e.target.value, party_id: '' })}><option value="client">Client</option><option value="vendor">Vendor</option><option value="contractor">Contractor</option><option value="other">Other</option></Select></Field>
          {f.party_type === 'other' ? <Field label="Party name"><Input required value={f.party_name} onChange={set('party_name')} /></Field>
            : <Field label="Party"><Select required value={f.party_id} onChange={set('party_id')}><option value="">Select…</option>{parties?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>}
          {!projectId && <Field label="Project"><Select value={f.project_id} onChange={set('project_id')}><option value="">—</option>{meta?.data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>}
          <Field label="Status"><Select value={f.status} onChange={set('status')}>{['draft', 'active', 'completed', 'terminated'].map((s) => <option key={s} value={s}>{humanize(s)}</option>)}</Select></Field>
          <Field label="Value (₹)"><Input type="number" min="0" value={f.value} onChange={set('value')} /></Field>
          <Field label="Start"><Input type="date" value={f.start_date} onChange={set('start_date')} /></Field><Field label="End"><Input type="date" min={f.start_date} value={f.end_date} onChange={set('end_date')} /></Field>
          <Field label="Signed on"><Input type="date" value={f.signed_on} onChange={set('signed_on')} /></Field><Field label="Renewal date"><Input type="date" value={f.renewal_date} onChange={set('renewal_date')} /></Field>
          <Field label="Notice (days)"><Input type="number" min="0" value={f.notice_days} onChange={set('notice_days')} /></Field>
        </div>
        <Field label="Key terms / notes"><Textarea rows={3} value={f.terms} onChange={set('terms')} placeholder={c ? 'Leave blank to keep existing terms' : ''} /></Field>
        <Field label={c ? 'Replace signed copy (optional)' : 'Signed copy (optional)'}><input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-sm" /></Field>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={st.isLoading}>Save</Button></div>
      </form>
    </Modal>
  );
}
