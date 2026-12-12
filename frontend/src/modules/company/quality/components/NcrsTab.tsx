import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  useAddNcrActionMutation, useCompleteNcrActionMutation, useCreateNcrMutation, useDeleteNcrActionMutation, useDeleteNcrMutation, useGetNcrQuery, useGetNcrsQuery,
  useGetQualityMetaQuery, useTransitionNcrMutation, useUpdateNcrMutation,
} from '../api/qualityApi';
import type { NcrCategory, NcrRow, NcrStatus, Severity } from '../types/quality.types';
import { Badge, Button, EmptyState, ErrorState, Field, Input, LoadingState, Select, Table, Tbody, Td, Textarea, Th, Thead, Tr } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { Drawer } from '../../shared/components/ui/drawer';
import { ProjectSelect } from '../../shared/components/ProjectSelect';
import { Bar, runWithToast } from '../../finance/components/shared';
import { humanize } from '../../shared/utils/format';

const sevTone = { critical: 'rust', major: 'amber', minor: 'navy' } as const;
const CATS: NcrCategory[] = ['workmanship', 'material', 'design', 'documentation', 'safety', 'other'];
const FLOW: { s: NcrStatus; l: string }[] = [{ s: 'open', l: 'Open' }, { s: 'in_progress', l: 'In progress' }, { s: 'pending_verification', l: 'Verification' }, { s: 'closed', l: 'Closed' }];
const icon: Record<string, string> = { raised: '🚩', assigned: '👤', started: '▶️', corrective_action_added: '🛠', preventive_action_added: '🛡', action_completed: '✅', root_cause: '🔎', sent_for_verification: '📨', returned: '↩️', closed: '🔒', reopened: '🔓' };

export function NcrsTab({ projectId }: { projectId?: number }) {
  const [f, setF] = useState({ status: 'open_all', severity: '', category: '', search: '' });
  const [pid, setPid] = useState<number | undefined>(projectId);
  const [page, setPage] = useState(1);
  const [newOpen, setNewOpen] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);
  const { data, isLoading, isError } = useGetNcrsQuery({ project_id: projectId ?? pid, status: f.status, severity: f.severity, category: f.category, search: f.search, page });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => { setF({ ...f, [k]: e.target.value }); setPage(1); };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-56"><Input placeholder="Search NCR no., title…" value={f.search} onChange={set('search')} /></div>
        {!projectId && <div className="w-64"><ProjectSelect allowAll value={pid} onChange={(v) => { setPid(v); setPage(1); }} /></div>}
        <Select value={f.status} onChange={set('status')}><option value="open_all">All open</option><option value="overdue">Overdue</option><option value="open">Open</option><option value="in_progress">In progress</option><option value="pending_verification">Awaiting verification</option><option value="closed">Closed</option><option value="">Everything</option></Select>
        <Select value={f.severity} onChange={set('severity')}><option value="">Any severity</option><option value="critical">Critical</option><option value="major">Major</option><option value="minor">Minor</option></Select>
        <Select value={f.category} onChange={set('category')}><option value="">Any category</option>{CATS.map((c) => <option key={c} value={c}>{humanize(c)}</option>)}</Select>
        <Button className="ml-auto" onClick={() => setNewOpen(true)}>+ Raise NCR</Button>
      </div>
      {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load NCRs." /> : !data?.data.length ? <EmptyState title="No NCRs match" /> : (
        <>
          <Table>
            <Thead><tr><Th>NCR</Th>{!projectId && <Th>Project</Th>}<Th>Severity</Th><Th>Category</Th><Th>Assignee</Th><Th>Due</Th><Th>Actions</Th><Th>Age</Th><Th>Status</Th></tr></Thead>
            <Tbody>{data.data.map((n: NcrRow) => (
              <Tr key={n.id}>
                <Td><button className="font-medium text-[--navy] hover:underline text-left" onClick={() => setOpenId(n.id)}>{n.ncr_no ?? `#${n.id}`}</button><span className="block text-xs text-[--steel] truncate max-w-[240px]">{n.title}</span></Td>
                {!projectId && <Td>{n.project}</Td>}
                <Td><Badge tone={sevTone[n.severity]}>{n.severity}</Badge></Td><Td className="capitalize">{humanize(n.category)}</Td><Td>{n.assignee ?? <span className="text-[--steel]">unassigned</span>}</Td>
                <Td className={n.overdue ? 'text-[--rust] font-medium' : ''}>{n.due_date?.slice(0, 10) ?? '—'}</Td>
                <Td className="min-w-[90px]">{n.actions_total ? <><span className="text-xs">{n.actions_done}/{n.actions_total}</span><Bar value={n.actions_done} max={n.actions_total} tone="green" /></> : <span className="text-xs text-[--steel]">none</span>}</Td>
                <Td>{n.age_days} d</Td>
                <Td><Badge tone={n.status === 'closed' ? 'green' : n.status === 'pending_verification' ? 'navy' : 'amber'}>{humanize(n.status)}</Badge></Td>
              </Tr>
            ))}</Tbody>
          </Table>
          {data.meta.last_page > 1 && <div className="flex justify-between text-xs text-[--steel]"><span>Page {data.meta.current_page} of {data.meta.last_page}</span><div className="flex gap-2"><Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button><Button variant="secondary" disabled={page >= data.meta.last_page} onClick={() => setPage(page + 1)}>Next</Button></div></div>}
        </>
      )}
      {newOpen && <NewNcrModal projectId={projectId} onClose={() => setNewOpen(false)} />}
      <Drawer open={openId !== null} onClose={() => setOpenId(null)} title="Non-conformance report" widthClassName="w-full sm:w-[600px]">{openId !== null && <NcrBody id={openId} onClose={() => setOpenId(null)} />}</Drawer>
    </div>
  );
}

function NewNcrModal({ projectId, onClose }: { projectId?: number; onClose: () => void }) {
  const { data: meta } = useGetQualityMetaQuery();
  const [create, st] = useCreateNcrMutation();
  const [f, setF] = useState({ project_id: projectId ? String(projectId) : '', title: '', description: '', category: 'workmanship' as NcrCategory, severity: 'minor' as Severity, location: '', assigned_to: '', due_date: '' });
  const submit = (e: FormEvent) => { e.preventDefault(); runWithToast(() => create({ project_id: Number(f.project_id), title: f.title, description: f.description, category: f.category, severity: f.severity, location: f.location || undefined, assigned_to: f.assigned_to ? Number(f.assigned_to) : undefined, due_date: f.due_date || undefined }).unwrap(), 'NCR raised', onClose); };
  return (
    <Modal open onClose={onClose} title="Raise non-conformance report" width="max-w-lg">
      <form onSubmit={submit} className="space-y-3">
        {!projectId && <Field label="Project"><ProjectSelect required value={f.project_id ? Number(f.project_id) : undefined} onChange={(v) => setF({ ...f, project_id: v ? String(v) : '' })} /></Field>}
        <Field label="Title"><Input required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Honeycombing in column C4" /></Field>
        <Field label="Description"><Textarea required rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Severity"><Select value={f.severity} onChange={(e) => setF({ ...f, severity: e.target.value as Severity })}><option value="minor">Minor</option><option value="major">Major</option><option value="critical">Critical</option></Select></Field>
          <Field label="Category"><Select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as NcrCategory })}>{CATS.map((c) => <option key={c} value={c}>{humanize(c)}</option>)}</Select></Field>
          <Field label="Assign to"><Select value={f.assigned_to} onChange={(e) => setF({ ...f, assigned_to: e.target.value })}><option value="">Unassigned</option>{meta?.data.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select></Field>
          <Field label="Due date" hint="Default: 3 / 7 / 14 days by severity"><Input type="date" value={f.due_date} onChange={(e) => setF({ ...f, due_date: e.target.value })} /></Field>
        </div>
        <Field label="Location"><Input value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></Field>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={st.isLoading || !f.project_id}>Raise NCR</Button></div>
      </form>
    </Modal>
  );
}

function NcrBody({ id, onClose }: { id: number; onClose: () => void }) {
  const { data, isLoading, isError } = useGetNcrQuery(id);
  const { data: meta } = useGetQualityMetaQuery();
  const [update] = useUpdateNcrMutation();
  const [transition] = useTransitionNcrMutation();
  const [addAction, addState] = useAddNcrActionMutation();
  const [completeAction] = useCompleteNcrActionMutation();
  const [delAction] = useDeleteNcrActionMutation();
  const [del] = useDeleteNcrMutation();
  const [step, setStep] = useState<{ to: NcrStatus; label: string; needsRemark: boolean } | null>(null);
  const [remark, setRemark] = useState('');
  const [rc, setRc] = useState<string | null>(null);
  const [pa, setPa] = useState<string | null>(null);
  const [act, setAct] = useState({ action_description: '', type: 'corrective' as 'corrective' | 'preventive', assigned_to: '', due_date: '' });

  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState message="Could not load this NCR." />;
  const n = data.data;
  const idx = FLOW.findIndex((s) => s.s === n.status);
  const closed = n.status === 'closed';
  const nextSteps: { to: NcrStatus; label: string; needsRemark: boolean; variant?: 'secondary' }[] =
    n.status === 'open' ? [{ to: 'in_progress', label: 'Start work', needsRemark: false }]
      : n.status === 'in_progress' ? [{ to: 'pending_verification', label: 'Send for verification', needsRemark: false }]
        : n.status === 'pending_verification' ? [{ to: 'closed', label: 'Verify & close', needsRemark: true }, { to: 'in_progress', label: 'Return for rework', needsRemark: true, variant: 'secondary' }]
          : [{ to: 'open', label: 'Reopen', needsRemark: true, variant: 'secondary' }];

  const saveText = () => runWithToast(() => update({ id, data: { root_cause: rc ?? n.root_cause ?? '', preventive_action: pa ?? n.preventive_action ?? '' } }).unwrap(), 'Saved', () => { setRc(null); setPa(null); });
  const go = () => step && runWithToast(() => transition({ id, to: step.to, remarks: remark || undefined }).unwrap(), step.label, () => { setStep(null); setRemark(''); });

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center gap-2 flex-wrap"><span className="font-mono text-sm">{n.ncr_no}</span><Badge tone={sevTone[n.severity]}>{n.severity}</Badge><Badge tone="neutral">{humanize(n.category)}</Badge>{n.overdue && <Badge tone="rust">overdue</Badge>}</div>
        <h3 className="font-display text-lg font-semibold mt-1">{n.title}</h3>
        <p className="text-xs text-[--steel]">{n.project}{n.location ? ` · ${n.location}` : ''} · raised by {n.raised_by_name ?? '—'} · {n.age_days} day(s)</p>
      </div>

      <ol className="flex items-center gap-1 text-[11px]">
        {FLOW.map((s, i) => <li key={s.s} className="flex items-center gap-1 flex-1"><span className={`flex-1 text-center py-1.5 rounded-md ${i < idx ? 'bg-[--green-bg] text-[--green]' : i === idx ? 'bg-[--navy] text-white font-medium' : 'bg-[--paper] text-[--steel]'}`}>{s.l}</span></li>)}
      </ol>

      <p className="text-sm whitespace-pre-line bg-[--paper] rounded-lg px-3 py-2">{n.description}</p>
      {n.inspection && <p className="text-xs text-[--steel]">From inspection: <Link className="text-[--navy]" to="/quality" onClick={onClose}>{n.inspection.title ?? `#${n.inspection.id}`}</Link> ({n.inspection.result}, {n.inspection.score !== null ? `${Number(n.inspection.score)}%` : '—'})</p>}

      <div className="grid grid-cols-2 gap-3">
        <Field label="Assigned to"><Select disabled={closed} value={n.assigned_to ?? ''} onChange={(e) => runWithToast(() => update({ id, data: { assigned_to: e.target.value ? Number(e.target.value) : null } }).unwrap(), 'Assignee updated')}><option value="">Unassigned</option>{meta?.data.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select></Field>
        <Field label="Due date"><Input disabled={closed} type="date" value={n.due_date?.slice(0, 10) ?? ''} onChange={(e) => runWithToast(() => update({ id, data: { due_date: e.target.value || null } }).unwrap(), 'Due date updated')} /></Field>
        <Field label="Severity"><Select disabled={closed} value={n.severity} onChange={(e) => runWithToast(() => update({ id, data: { severity: e.target.value as Severity } }).unwrap(), 'Severity updated')}><option value="minor">Minor</option><option value="major">Major</option><option value="critical">Critical</option></Select></Field>
      </div>

      <div className="space-y-2">
        <Field label={`Root cause${n.severity !== 'minor' ? ' (required to verify)' : ''}`}><Textarea disabled={closed} rows={2} value={rc ?? n.root_cause ?? ''} onChange={(e) => setRc(e.target.value)} placeholder="Why did this happen?" /></Field>
        <Field label="Preventive action / lessons"><Textarea disabled={closed} rows={2} value={pa ?? n.preventive_action ?? ''} onChange={(e) => setPa(e.target.value)} placeholder="How do we stop it recurring?" /></Field>
        {(rc !== null || pa !== null) && <Button variant="secondary" onClick={saveText}>Save notes</Button>}
      </div>

      <div className="space-y-2">
        <h4 className="text-[12px] font-mono uppercase tracking-wide text-[--steel]">Corrective & preventive actions ({n.actions.filter((a) => a.status === 'completed').length}/{n.actions.length})</h4>
        {!n.actions.length && <p className="text-sm text-[--steel]">No actions yet.</p>}
        <ul className="space-y-2">{n.actions.map((a) => (
          <li key={a.id} className="border border-[--line] rounded-lg p-3 bg-white text-[13px]">
            <div className="flex items-start gap-2"><span className="mt-0.5">{a.status === 'completed' ? '✅' : a.overdue ? '⚠️' : '⬜'}</span>
              <div className="flex-1"><div><Badge tone={a.type === 'preventive' ? 'navy' : 'amber'}>{a.type}</Badge> {a.action_description}</div>
                <div className="text-xs text-[--steel]">{[a.assignee, a.due_date ? `due ${a.due_date.slice(0, 10)}` : null].filter(Boolean).join(' · ')}{a.status === 'completed' && a.completion_remarks ? ` — “${a.completion_remarks}”` : ''}</div></div>
              {a.status !== 'completed' && !closed && <div className="flex gap-3 text-xs">
                <button className="text-[--green] font-medium" onClick={() => { const r = prompt('Completion note (optional)') ?? undefined; runWithToast(() => completeAction({ id: a.id, remarks: r }).unwrap(), 'Action completed'); }}>Done</button>
                <button className="text-[--rust] font-medium" onClick={() => runWithToast(() => delAction(a.id).unwrap(), 'Action removed')}>✕</button></div>}
            </div>
          </li>
        ))}</ul>
        {!closed && (
          <form className="grid grid-cols-6 gap-2 items-end" onSubmit={(e) => { e.preventDefault(); runWithToast(() => addAction({ id, action_description: act.action_description, type: act.type, assigned_to: act.assigned_to ? Number(act.assigned_to) : undefined, due_date: act.due_date || undefined }).unwrap(), 'Action added', () => setAct({ ...act, action_description: '' })); }}>
            <div className="col-span-6"><Input required placeholder="Add an action…" value={act.action_description} onChange={(e) => setAct({ ...act, action_description: e.target.value })} /></div>
            <div className="col-span-2"><Select value={act.type} onChange={(e) => setAct({ ...act, type: e.target.value as 'corrective' | 'preventive' })}><option value="corrective">Corrective</option><option value="preventive">Preventive</option></Select></div>
            <div className="col-span-2"><Select value={act.assigned_to} onChange={(e) => setAct({ ...act, assigned_to: e.target.value })}><option value="">Assignee…</option>{meta?.data.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select></div>
            <div className="col-span-1"><Input type="date" value={act.due_date} onChange={(e) => setAct({ ...act, due_date: e.target.value })} /></div>
            <Button type="submit" variant="secondary" disabled={addState.isLoading}>Add</Button>
          </form>
        )}
      </div>

      <div className="flex flex-wrap gap-2 pt-3 border-t border-[--line]">
        {nextSteps.map((s) => <Button key={s.to + s.label} variant={s.variant ?? 'primary'} onClick={() => { if (s.needsRemark) { setStep(s); setRemark(''); } else runWithToast(() => transition({ id, to: s.to }).unwrap(), s.label); }}>{s.label}</Button>)}
        {n.status === 'open' && <Button variant="danger" className="ml-auto" onClick={() => { if (confirm('Delete this NCR?')) runWithToast(() => del(id).unwrap(), 'NCR deleted', onClose); }}>Delete</Button>}
      </div>
      {closed && n.closure_remarks && <p className="text-sm bg-[--green-bg] text-[--green] rounded-lg px-3 py-2">Closed by {n.closed_by_name}: {n.closure_remarks}</p>}

      <div>
        <h4 className="text-[12px] font-mono uppercase tracking-wide text-[--steel] mb-2">History</h4>
        <ul className="space-y-1.5">{n.activity.map((a, i) => <li key={i} className="text-[13px] flex gap-2"><span>{icon[a.action] ?? '•'}</span><div><span className="font-medium">{a.user ?? 'System'}</span> {humanize(a.action)}{a.remarks ? <span className="text-[--steel]"> — {a.remarks}</span> : null}<div className="text-xs text-[--steel]">{a.at.slice(0, 16).replace('T', ' ')}</div></div></li>)}</ul>
      </div>

      <Modal open={!!step} onClose={() => setStep(null)} title={step?.label ?? ''}>
        <div className="space-y-3"><Field label="Remarks (required)"><Textarea rows={3} value={remark} onChange={(e) => setRemark(e.target.value)} /></Field>
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setStep(null)}>Cancel</Button><Button disabled={!remark.trim()} onClick={go}>{step?.label}</Button></div></div>
      </Modal>
    </div>
  );
}
