import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  useCancelReviewMutation, useDeleteDocumentMutation, useGetDmsMetaQuery, useGetDocumentQuery, useRejectReviewMutation, useRequestReviewMutation, useSetDocumentStatusMutation,
  useSignReviewMutation, useUpdateDocumentMutation, useUploadVersionMutation,
} from '../api/dmsApi';
import type { DocApproval, DocStatus } from '../types/dms.types';
import { SignaturePad } from './SignaturePad';
import { Badge, Button, ErrorState, Field, Input, LoadingState, Select, Textarea } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { Drawer } from '../../shared/components/ui/drawer';
import { Tabs } from '../../clients/components/Tabs';
import { humanize, today } from '../../shared/utils/format';
import { runWithToast } from '../../finance/components/shared';
import { downloadDocument, fileIcon, fileSize, previewUrlFor, signatureUrlFor } from '../lib/fileActions';

export const statusTone: Record<DocStatus, 'neutral' | 'amber' | 'green' | 'rust' | 'navy'> = { draft: 'neutral', in_review: 'amber', approved: 'green', rejected: 'rust', superseded: 'navy', archived: 'neutral' };
const dt = (v: string) => new Date(v.replace(' ', 'T')).toLocaleString();
const ACT: Record<string, string> = { uploaded: '⬆️', viewed: '👁', downloaded: '⬇️', new_version: '🆕', edited: '✏️', moved: '📁', status: '🏷', review_requested: '📨', signed: '✍️', review_rejected: '❌', review_withdrawn: '↩️', deleted: '🗑', contract_created: '📜', contract_updated: '📜' };

export function DocumentDrawer({ id, onClose }: { id: number | null; onClose: () => void }) {
  return <Drawer open={id !== null} onClose={onClose} title="Document" widthClassName="w-full sm:w-[640px]">{id !== null && <Body id={id} onClose={onClose} />}</Drawer>;
}

function Preview({ id, mime, name }: { id: number; mime: string | null; name: string | null }) {
  const [url, setUrl] = useState<string | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    let live = true; let made: string | null = null;
    previewUrlFor(id).then((u) => { made = u; if (live) setUrl(u); else URL.revokeObjectURL(u); }).catch(() => live && setErr(true));
    return () => { live = false; if (made) URL.revokeObjectURL(made); };
  }, [id]);
  if (err) return <div className="h-40 flex items-center justify-center text-sm text-[--steel] bg-[--paper] rounded-lg">Preview unavailable — download the file.</div>;
  if (!url) return <div className="h-40 flex items-center justify-center text-sm text-[--steel] bg-[--paper] rounded-lg animate-pulse">Loading preview…</div>;
  return mime === 'application/pdf' ? <iframe title={name ?? 'preview'} src={url} className="w-full h-[360px] rounded-lg border border-[--line]" /> : <img src={url} alt={name ?? ''} className="max-h-[360px] mx-auto rounded-lg border border-[--line]" />;
}

function Body({ id, onClose }: { id: number; onClose: () => void }) {
  const { data, isLoading, isError } = useGetDocumentQuery(id);
  const [update] = useUpdateDocumentMutation();
  const [setStatus] = useSetDocumentStatusMutation();
  const [del] = useDeleteDocumentMutation();
  const [verOpen, setVerOpen] = useState(false);
  const [reqOpen, setReqOpen] = useState(false);
  const [edit, setEdit] = useState(false);

  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState message="This document no longer exists or you don't have access." />;
  const d = data.data;

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center gap-2 flex-wrap"><Badge tone={statusTone[d.status]}>{humanize(d.status)}</Badge><Badge tone="navy">{d.category_label}</Badge>{d.is_confidential && <Badge tone="rust">🔒 confidential</Badge>}
          {d.expires_in_days !== null && <Badge tone={d.expires_in_days < 0 ? 'rust' : d.expires_in_days <= 30 ? 'amber' : 'neutral'}>{d.expires_in_days < 0 ? `expired ${-d.expires_in_days} d ago` : `expires in ${d.expires_in_days} d`}</Badge>}</div>
        <h3 className="font-display text-lg font-semibold mt-2">{d.title}</h3>
        <p className="text-xs text-[--steel]">{[d.doc_number, d.revision ? `Rev ${d.revision}` : null, `v${d.version}`, d.project, d.folder].filter(Boolean).join(' · ')}</p>
      </div>

      {d.can_preview && d.is_current_file ? <Preview id={id} mime={d.mime_type} name={d.file_name} /> : (
        <div className="flex items-center gap-3 bg-[--paper] rounded-lg p-4"><span className="text-3xl">{fileIcon(d.mime_type, d.file_name)}</span><div className="text-sm"><div className="font-medium">{d.file_name ?? 'External link'}</div><div className="text-xs text-[--steel]">{fileSize(d.file_size)} · no inline preview for this type</div></div></div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => runWithToast(() => downloadDocument(id, d.file_name), 'Download started')}>⬇ Download</Button>
        <Button variant="secondary" onClick={() => setReqOpen(true)}>Request review / signature</Button>
        {d.can_edit && <Button variant="secondary" onClick={() => setVerOpen(true)}>Upload new version</Button>}
        {d.can_edit && <Button variant="secondary" onClick={() => setEdit(true)}>Edit details</Button>}
        {d.can_edit && <Button variant="danger" className="ml-auto" onClick={() => { if (confirm('Delete this document?')) runWithToast(() => del(id).unwrap(), 'Document deleted', onClose); }}>Delete</Button>}
      </div>

      <Tabs defaultKey="details" tabs={[
        { key: 'details', label: 'Details', content: (
          <div className="space-y-3 text-[13px]">
            {d.description && <p className="bg-[--paper] rounded-lg px-3 py-2 whitespace-pre-line">{d.description}</p>}
            <dl className="grid grid-cols-2 gap-y-1.5">
              <dt className="text-[--steel]">File</dt><dd className="truncate">{d.file_name ?? '—'} ({fileSize(d.file_size)})</dd>
              <dt className="text-[--steel]">Uploaded by</dt><dd>{d.uploader ?? '—'}</dd>
              <dt className="text-[--steel]">Uploaded</dt><dd>{dt(d.uploaded_at)}</dd>
              <dt className="text-[--steel]">Downloads</dt><dd>{d.download_count}</dd>
              {d.discipline && <><dt className="text-[--steel]">Discipline</dt><dd className="capitalize">{d.discipline}</dd></>}
            </dl>
            {d.tags.length > 0 && <div className="flex flex-wrap gap-1">{d.tags.map((t) => <Badge key={t} tone="neutral">#{t}</Badge>)}</div>}
            {d.contracts.length > 0 && <p className="text-xs text-[--steel]">Linked contract: {d.contracts.map((c) => c.contract_number).join(', ')}</p>}
            {d.can_edit && (
              <div className="flex items-center gap-2 pt-2 border-t border-[--line]"><span className="text-xs text-[--steel]">Set status:</span>
                {(['draft', 'approved', 'superseded', 'archived'] as const).map((s) => <button key={s} disabled={d.status === s} onClick={() => runWithToast(() => setStatus({ id, status: s }).unwrap(), `Marked ${s}`)} className={`text-xs px-2 py-1 rounded-md border ${d.status === s ? 'bg-[--navy] text-white border-[--navy]' : 'border-[--line] hover:bg-[--paper]'}`}>{humanize(s)}</button>)}
              </div>
            )}
          </div>
        ) },
        { key: 'review', label: 'Review & signatures', badge: d.approvals.filter((a) => a.status === 'pending').length || undefined, content: <ReviewPanel docId={id} approvals={d.approvals} version={d.version} /> },
        { key: 'versions', label: 'Versions', badge: d.version, content: (
          <ul className="space-y-2">
            <li className="border border-[--navy]/40 bg-[#f3f6fa] rounded-lg p-3 text-[13px] flex items-center gap-3"><div className="flex-1"><b>v{d.version}</b> <Badge tone="green">current</Badge>{d.revision && <span className="text-[--steel]"> · Rev {d.revision}</span>}<div className="text-xs text-[--steel]">{d.file_name} · {fileSize(d.file_size)}</div></div></li>
            {d.versions.map((v) => (
              <li key={v.id} className="border border-[--line] rounded-lg p-3 text-[13px] flex items-center gap-3 bg-white"><div className="flex-1"><b>v{v.version_no}</b>{v.revision && <span className="text-[--steel]"> · Rev {v.revision}</span>}<div className="text-xs text-[--steel]">{v.file_name ?? 'link'} · {fileSize(v.file_size)} · {v.changed_by ?? '—'} · {dt(v.changed_at)}{v.notes ? ` — ${v.notes}` : ''}</div></div>
                <button className="text-xs text-[--navy] font-medium" onClick={() => runWithToast(() => downloadDocument(id, v.file_name, v.version_no), 'Download started')}>Download</button></li>
            ))}
          </ul>
        ) },
        { key: 'activity', label: 'Activity', content: (
          <ul className="space-y-1.5">{d.activity.map((a, i) => <li key={i} className="text-[13px] flex gap-2"><span>{ACT[a.action] ?? '•'}</span><div><span className="font-medium">{a.user ?? 'System'}</span> {humanize(a.action)}{a.details ? <span className="text-[--steel]"> — {a.details}</span> : null}<div className="text-xs text-[--steel]">{dt(a.at)}</div></div></li>)}</ul>
        ) },
      ]} />

      {verOpen && <VersionModal id={id} current={d.version} onClose={() => setVerOpen(false)} />}
      {reqOpen && <RequestModal id={id} onClose={() => setReqOpen(false)} />}
      {edit && <EditModal id={id} d={d} update={update} onClose={() => setEdit(false)} />}
    </div>
  );
}

function ReviewPanel({ docId, approvals, version }: { docId: number; approvals: DocApproval[]; version: number }) {
  const [signing, setSigning] = useState<DocApproval | null>(null);
  const [rejecting, setRejecting] = useState<DocApproval | null>(null);
  const [cancel] = useCancelReviewMutation();
  if (!approvals.length) return <p className="text-sm text-[--steel]">No review requested yet. Use “Request review / signature” above.</p>;
  return (
    <div className="space-y-3">
      {approvals.map((a) => (
        <div key={a.id} className={`border rounded-lg p-3 bg-white ${a.status === 'pending' ? 'border-[--amber]' : 'border-[--line]'}`}>
          <div className="flex items-start justify-between gap-2">
            <div className="text-[13px]"><b>{a.approver}</b> <Badge tone={a.status === 'approved' ? 'green' : a.status === 'rejected' ? 'rust' : a.status === 'pending' ? 'amber' : 'neutral'}>{a.status}</Badge>{a.outdated && <Badge tone="amber">signed older version v{a.signed_version}</Badge>}
              <div className="text-xs text-[--steel]">Requested by {a.requested_by ?? '—'}{a.due_date ? ` · due ${a.due_date.slice(0, 10)}` : ''}{a.message ? ` — “${a.message}”` : ''}</div></div>
            {a.status === 'pending' && <button className="text-xs text-[--steel] hover:text-[--rust]" onClick={() => runWithToast(() => cancel(a.id).unwrap(), 'Review withdrawn')}>Withdraw</button>}
          </div>
          {a.status === 'approved' && (
            <div className="mt-2 flex items-center gap-4 border-t border-[--line] pt-2">
              {a.has_signature ? <SigImage id={a.id} /> : <span className="font-display italic text-xl text-[--navy]">{a.signed_name}</span>}
              <div className="text-xs text-[--steel]">Signed by <b className="text-[--ink]">{a.signed_name}</b><br />{a.signed_at && dt(a.signed_at)} · v{a.signed_version ?? version}{a.remarks ? <><br />“{a.remarks}”</> : null}</div>
            </div>
          )}
          {a.status === 'rejected' && <p className="mt-2 text-xs text-[--rust] border-t border-[--line] pt-2">Rejected{a.signed_at ? ` · ${dt(a.signed_at)}` : ''}: {a.remarks}</p>}
          {a.can_sign && <div className="flex gap-2 mt-3"><Button onClick={() => setSigning(a)}>Review & sign</Button><Button variant="danger" onClick={() => setRejecting(a)}>Reject</Button></div>}
        </div>
      ))}
      {signing && <SignModal a={signing} docId={docId} onClose={() => setSigning(null)} />}
      {rejecting && <RejectModal a={rejecting} onClose={() => setRejecting(null)} />}
    </div>
  );
}

function SigImage({ id }: { id: number }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => { let live = true; let made: string | null = null; signatureUrlFor(id).then((u) => { made = u; if (live) setUrl(u); else URL.revokeObjectURL(u); }).catch(() => undefined); return () => { live = false; if (made) URL.revokeObjectURL(made); }; }, [id]);
  return url ? <img src={url} alt="signature" className="h-14 bg-white border border-[--line] rounded" /> : <div className="h-14 w-28 bg-[--paper] rounded animate-pulse" />;
}

function SignModal({ a, onClose }: { a: DocApproval; docId: number; onClose: () => void }) {
  const [sign, st] = useSignReviewMutation();
  const me = (() => { try { return JSON.parse(localStorage.getItem('auth_user') ?? '{}')?.name as string | undefined; } catch { return undefined; } })();
  const [mode, setMode] = useState<'drawn' | 'typed'>('drawn');
  const [png, setPng] = useState<string | null>(null);
  const [name, setName] = useState(me ?? '');
  const [remarks, setRemarks] = useState('');
  const [agree, setAgree] = useState(false);
  const ready = agree && name.trim() && (mode === 'typed' || !!png);
  return (
    <Modal open onClose={onClose} title="Review & sign" width="max-w-lg">
      <div className="space-y-3">
        <p className="text-xs text-[--steel]">By signing you confirm you have reviewed this version. Your signature, name, time, IP address and the file’s fingerprint are recorded. This is a click-to-sign record, not a government-issued digital certificate.</p>
        <div className="inline-flex rounded-lg border border-[--line] overflow-hidden text-xs">{(['drawn', 'typed'] as const).map((m) => <button key={m} type="button" onClick={() => setMode(m)} className={`px-3 py-1.5 ${mode === m ? 'bg-[--navy] text-white' : 'bg-white text-[--steel]'}`}>{m === 'drawn' ? 'Draw signature' : 'Type name'}</button>)}</div>
        {mode === 'drawn' ? <SignaturePad onChange={setPng} /> : <div className="border border-[--line] rounded-lg bg-white px-4 py-6 text-center font-display italic text-3xl text-[--navy] min-h-[84px]">{name || 'Your name'}</div>}
        <Field label="Full name"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Remarks (optional)"><Textarea rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} /></Field>
        <label className="flex items-start gap-2 text-sm"><input className="mt-1" type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />I have reviewed this document and agree to sign it.</label>
        <div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button disabled={!ready || st.isLoading} onClick={() => runWithToast(() => sign({ id: a.id, signature_type: mode, signature_data: mode === 'drawn' ? png ?? undefined : undefined, signed_name: name, remarks: remarks || undefined, agree: true }).unwrap(), 'Signed — thank you', onClose)}>Sign document</Button></div>
      </div>
    </Modal>
  );
}

function RejectModal({ a, onClose }: { a: DocApproval; onClose: () => void }) {
  const [rej, st] = useRejectReviewMutation();
  const [remarks, setRemarks] = useState('');
  return (
    <Modal open onClose={onClose} title="Reject document">
      <div className="space-y-3"><Field label="Reason (required)"><Textarea rows={3} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="What needs to change?" /></Field>
        <div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="danger" disabled={!remarks.trim() || st.isLoading} onClick={() => runWithToast(() => rej({ id: a.id, remarks }).unwrap(), 'Document rejected', onClose)}>Reject</Button></div></div>
    </Modal>
  );
}

function RequestModal({ id, onClose }: { id: number; onClose: () => void }) {
  const { data: meta } = useGetDmsMetaQuery();
  const [req, st] = useRequestReviewMutation();
  const [ids, setIds] = useState<number[]>([]);
  const [due, setDue] = useState('');
  const [msg, setMsg] = useState('');
  return (
    <Modal open onClose={onClose} title="Request review & signature">
      <div className="space-y-3">
        <Field label="Reviewers"><div className="max-h-44 overflow-auto border border-[--line] rounded-lg divide-y divide-[--line]">{meta?.data.users.map((u) => (
          <label key={u.id} className="flex items-center gap-2 px-3 py-1.5 text-sm cursor-pointer hover:bg-[--paper]"><input type="checkbox" checked={ids.includes(u.id)} onChange={(e) => setIds(e.target.checked ? [...ids, u.id] : ids.filter((x) => x !== u.id))} />{u.name}</label>
        ))}</div></Field>
        <div className="grid grid-cols-2 gap-3"><Field label="Due date"><Input type="date" min={today()} value={due} onChange={(e) => setDue(e.target.value)} /></Field></div>
        <Field label="Message"><Textarea rows={2} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="What should they check?" /></Field>
        <div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button disabled={!ids.length || st.isLoading} onClick={() => runWithToast(() => req({ id, approver_ids: ids, due_date: due || undefined, message: msg || undefined }).unwrap(), 'Review requested', onClose)}>Send request</Button></div>
      </div>
    </Modal>
  );
}

function VersionModal({ id, current, onClose }: { id: number; current: number; onClose: () => void }) {
  const [up, st] = useUploadVersionMutation();
  const [file, setFile] = useState<File | null>(null);
  const [rev, setRev] = useState('');
  const [notes, setNotes] = useState('');
  return (
    <Modal open onClose={onClose} title={`Upload new version (v${current + 1})`}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!file) return; const fd = new FormData(); fd.append('file', file); if (rev) fd.append('revision', rev); if (notes) fd.append('notes', notes); runWithToast(() => up({ id, form: fd }).unwrap(), 'New version uploaded', onClose); }}>
        <input type="file" required onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-sm" />
        <div className="grid grid-cols-2 gap-3"><Field label="New revision"><Input value={rev} onChange={(e) => setRev(e.target.value)} placeholder="B" /></Field></div>
        <Field label="What changed?"><Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
        <p className="text-xs text-[--steel]">The current file stays in the version history. Any pending review is withdrawn and the status returns to draft.</p>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={!file || st.isLoading}>Upload</Button></div>
      </form>
    </Modal>
  );
}

function EditModal({ id, d, update, onClose }: { id: number; d: import('../types/dms.types').DocDetail; update: ReturnType<typeof useUpdateDocumentMutation>[0]; onClose: () => void }) {
  const { data: meta } = useGetDmsMetaQuery();
  const [f, setF] = useState({ title: d.title, category: d.category, doc_number: d.doc_number ?? '', revision: d.revision ?? '', discipline: d.discipline ?? '', description: d.description ?? '', tags: d.tags.join(', '), expires_on: d.expires_on?.slice(0, 10) ?? '', is_confidential: d.is_confidential });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  return (
    <Modal open onClose={onClose} title="Edit details" width="max-w-lg">
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); runWithToast(() => update({ id, data: { title: f.title, category: f.category, doc_number: f.doc_number || null, revision: f.revision || null, discipline: f.discipline || null, description: f.description || null, tags: f.tags.split(',').map((t) => t.trim()).filter(Boolean), expires_on: f.expires_on || null, is_confidential: f.is_confidential } }).unwrap(), 'Saved', onClose); }}>
        <Field label="Title"><Input required value={f.title} onChange={set('title')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Category"><Select value={f.category} onChange={set('category')}>{meta?.data.categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</Select></Field>
          <Field label="Document number"><Input value={f.doc_number} onChange={set('doc_number')} /></Field>
          <Field label="Revision"><Input value={f.revision} onChange={set('revision')} /></Field>
          <Field label="Discipline"><Select value={f.discipline} onChange={set('discipline')}><option value="">—</option>{meta?.data.disciplines.map((x) => <option key={x} value={x}>{x}</option>)}</Select></Field>
          <Field label="Expiry date"><Input type="date" value={f.expires_on} onChange={set('expires_on')} /></Field>
          <Field label="Tags"><Input value={f.tags} onChange={set('tags')} /></Field>
        </div>
        <Field label="Description"><Textarea rows={2} value={f.description} onChange={set('description')} /></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.is_confidential} onChange={(e) => setF({ ...f, is_confidential: e.target.checked })} />Confidential</label>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit">Save</Button></div>
      </form>
    </Modal>
  );
}

export { Link };
