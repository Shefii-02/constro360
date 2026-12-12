import { useState, type FormEvent } from 'react';
import { useDeleteWorkflowMutation, useGetApprovalMetaQuery, useGetWorkflowsQuery, useProcessApprovalsMutation, useResolveWorkflowQuery, useSaveWorkflowMutation, useToggleWorkflowMutation } from '../api/approvalApi';
import type { RefType, Workflow, WorkflowLevel, WorkflowPayload } from '../types/approval.types';
import { Badge, Button, EmptyState, ErrorState, Field, Input, LoadingState, Select, Textarea } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { formatMoney } from '../../shared/utils/format';
import { runWithToast } from '../../finance/components/shared';

const range = (w: Workflow) => (w.min_amount || w.max_amount ? `${w.min_amount ? `≥ ${formatMoney(Number(w.min_amount))}` : ''}${w.min_amount && w.max_amount ? ' to ' : ''}${w.max_amount ? `≤ ${formatMoney(Number(w.max_amount))}` : ''}` : 'any amount');

export function WorkflowsTab() {
  const { data, isLoading, isError } = useGetWorkflowsQuery();
  const [toggle] = useToggleWorkflowMutation();
  const [del] = useDeleteWorkflowMutation();
  const [proc, procState] = useProcessApprovalsMutation();
  const [edit, setEdit] = useState<Workflow | 'new' | null>(null);
  const [sim, setSim] = useState(false);

  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState message="Workflow configuration is available to Super Admin, CEO and HR Manager." />;
  const groups = data.data.reduce<Record<string, Workflow[]>>((a, w) => { (a[w.type_label] ??= []).push(w); return a; }, {});

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => setEdit('new')}>+ New workflow</Button>
        <Button variant="secondary" onClick={() => setSim(true)}>Test a routing</Button>
        <Button variant="secondary" disabled={procState.isLoading} onClick={() => runWithToast(async () => { const r = await proc().unwrap(); return r; }, 'Reminders & escalations processed')}>Run reminders / escalation now</Button>
        <p className="text-xs text-[--steel] ml-auto max-w-sm text-right">The system picks the most specific active workflow: project → department → amount range → priority. Reminders and escalations run hourly (server scheduler must be running).</p>
      </div>
      {!data.data.length ? <EmptyState title="No workflows yet" /> : Object.entries(groups).map(([label, list]) => (
        <div key={label} className="space-y-2">
          <h3 className="font-display text-[15px] font-semibold">{label}</h3>
          <div className="grid lg:grid-cols-2 gap-3">
            {list.map((w) => (
              <div key={w.id} className={`bg-white border rounded-xl p-4 ${w.is_active ? 'border-[--line]' : 'border-dashed border-[--line] opacity-70'}`}>
                <div className="flex items-start justify-between gap-2">
                  <div><div className="font-semibold text-[14px]">{w.name}</div><div className="text-xs text-[--steel]">{range(w)}{w.project ? ` · project ${w.project}` : ''}{w.department ? ` · ${w.department}` : ''} · priority {w.priority}</div></div>
                  <div className="flex items-center gap-1.5">{w.open_requests > 0 && <Badge tone="amber">{w.open_requests} open</Badge>}<Badge tone={w.is_active ? 'green' : 'neutral'}>{w.is_active ? 'active' : 'off'}</Badge></div>
                </div>
                <ol className="mt-3 space-y-1.5">
                  {w.levels.map((l) => (
                    <li key={l.id} className="flex items-center gap-2 text-[13px]"><span className="w-5 h-5 rounded-full bg-[--navy] text-white text-[11px] flex items-center justify-center">{l.sequence}</span>
                      <span className="font-medium">{l.name || `Level ${l.sequence}`}</span><span className="text-[--steel]">→ {l.approver_label}</span><span className="text-xs text-[--steel] ml-auto whitespace-nowrap">{l.escalation_hours} h{l.escalate_label ? ` → ${l.escalate_label}` : ''}</span></li>
                  ))}
                </ol>
                <div className="flex gap-4 mt-3 pt-3 border-t border-[--line] text-xs">
                  <button className="text-[--navy] font-medium" onClick={() => setEdit(w)}>Edit</button>
                  <button className="text-[--navy] font-medium" onClick={() => runWithToast(() => toggle(w.id).unwrap(), w.is_active ? 'Workflow turned off' : 'Workflow turned on')}>{w.is_active ? 'Turn off' : 'Turn on'}</button>
                  <button className="text-[--rust] font-medium ml-auto" onClick={() => { if (confirm('Delete this workflow?')) runWithToast(() => del(w.id).unwrap(), 'Workflow deleted'); }}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
      {edit !== null && <WorkflowModal wf={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
      {sim && <SimulatorModal onClose={() => setSim(false)} />}
    </div>
  );
}

const blankLevel = (): Omit<WorkflowLevel, 'id'> => ({ name: '', approver_type: 'role', approver_role_id: null, approver_user_id: null, escalate_to_role_id: null, escalation_hours: 24, reminder_hours: 12 });

function WorkflowModal({ wf, onClose }: { wf?: Workflow; onClose: () => void }) {
  const { data: meta } = useGetApprovalMetaQuery();
  const [save, st] = useSaveWorkflowMutation();
  const [f, setF] = useState({ name: wf?.name ?? '', description: wf?.description ?? '', reference_type: (wf?.reference_type ?? 'expense') as RefType, min_amount: wf?.min_amount ?? '', max_amount: wf?.max_amount ?? '', project_id: String(wf?.project_id ?? ''), department_id: String(wf?.department_id ?? ''), priority: String(wf?.priority ?? 0) });
  const [levels, setLevels] = useState<Omit<WorkflowLevel, 'id'>[]>(wf?.levels.map((l) => ({ ...l })) ?? [blankLevel()]);
  const setL = (i: number, patch: Partial<WorkflowLevel>) => setLevels((ls) => ls.map((l, k) => (k === i ? { ...l, ...patch } : l)));
  const move = (i: number, d: -1 | 1) => setLevels((ls) => { const j = i + d; if (j < 0 || j >= ls.length) return ls; const c = [...ls]; [c[i], c[j]] = [c[j], c[i]]; return c; });
  const num = (v: string) => (v === '' ? null : Number(v));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const payload: WorkflowPayload = {
      name: f.name, description: f.description || null, reference_type: f.reference_type, min_amount: num(String(f.min_amount)), max_amount: num(String(f.max_amount)),
      project_id: num(f.project_id), department_id: num(f.department_id), priority: Number(f.priority) || 0,
      levels: levels.map((l) => ({ name: l.name || null, approver_type: l.approver_type, approver_role_id: l.approver_type === 'role' ? l.approver_role_id : null, approver_user_id: l.approver_type === 'user' ? l.approver_user_id : null, escalate_to_role_id: l.escalate_to_role_id, escalation_hours: Number(l.escalation_hours) || 24, reminder_hours: Number(l.reminder_hours) || 12 })),
    };
    runWithToast(() => save({ id: wf?.id, data: payload }).unwrap(), 'Workflow saved', onClose);
  };

  return (
    <Modal open onClose={onClose} title={wf ? 'Edit workflow' : 'New workflow'} width="max-w-3xl">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Name"><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Expense above ₹50,000" /></Field>
          <Field label="Applies to"><Select value={f.reference_type} onChange={(e) => setF({ ...f, reference_type: e.target.value as RefType })}>{meta?.data.types.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</Select></Field>
          <Field label="Minimum amount (₹)" hint="Leave blank for no lower limit"><Input type="number" min="0" value={f.min_amount} onChange={(e) => setF({ ...f, min_amount: e.target.value })} /></Field>
          <Field label="Maximum amount (₹)" hint="Leave blank for no upper limit"><Input type="number" min="0" value={f.max_amount} onChange={(e) => setF({ ...f, max_amount: e.target.value })} /></Field>
          <Field label="Only for project"><Select value={f.project_id} onChange={(e) => setF({ ...f, project_id: e.target.value })}><option value="">Any project</option>{meta?.data.projects.map((p) => <option key={p.id} value={p.id}>{p.project_code} — {p.name}</option>)}</Select></Field>
          <Field label="Only for requester's department"><Select value={f.department_id} onChange={(e) => setF({ ...f, department_id: e.target.value })}><option value="">Any department</option>{meta?.data.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></Field>
          <Field label="Priority" hint="Higher wins when two workflows match equally"><Input type="number" min="0" value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })} /></Field>
          <Field label="Description"><Textarea rows={1} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between"><h4 className="text-[12px] font-mono uppercase tracking-wide text-[--steel]">Approval levels (in order)</h4><Button type="button" variant="secondary" onClick={() => setLevels([...levels, blankLevel()])} disabled={levels.length >= 8}>+ Add level</Button></div>
          {levels.map((l, i) => (
            <div key={i} className="border border-[--line] rounded-lg p-3 bg-[--paper]/40 space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[--navy] text-white text-xs flex items-center justify-center">{i + 1}</span>
                <Input className="flex-1" placeholder="Level name (e.g. Finance approval)" value={l.name ?? ''} onChange={(e) => setL(i, { name: e.target.value })} />
                <button type="button" className="px-1.5 text-[--steel] disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                <button type="button" className="px-1.5 text-[--steel] disabled:opacity-30" disabled={i === levels.length - 1} onClick={() => move(i, 1)}>↓</button>
                <button type="button" className="px-1.5 text-[--rust] disabled:opacity-30" disabled={levels.length === 1} onClick={() => setLevels(levels.filter((_, k) => k !== i))}>✕</button>
              </div>
              <div className="grid sm:grid-cols-4 gap-2">
                <Select value={l.approver_type} onChange={(e) => setL(i, { approver_type: e.target.value as WorkflowLevel['approver_type'] })}><option value="role">Anyone with role</option><option value="user">A specific person</option><option value="manager">Requester’s manager</option></Select>
                {l.approver_type === 'role' && <Select required value={l.approver_role_id ?? ''} onChange={(e) => setL(i, { approver_role_id: Number(e.target.value) || null })}><option value="">Role…</option>{meta?.data.roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</Select>}
                {l.approver_type === 'user' && <Select required value={l.approver_user_id ?? ''} onChange={(e) => setL(i, { approver_user_id: Number(e.target.value) || null })}><option value="">Person…</option>{meta?.data.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select>}
                {l.approver_type === 'manager' && <div className="text-xs text-[--steel] self-center">Uses “Reports to” on the HR profile</div>}
                <div className="flex items-center gap-1 text-xs"><Input type="number" min="1" value={l.escalation_hours} onChange={(e) => setL(i, { escalation_hours: Number(e.target.value) })} /><span className="whitespace-nowrap text-[--steel]">h SLA</span></div>
                <Select value={l.escalate_to_role_id ?? ''} onChange={(e) => setL(i, { escalate_to_role_id: Number(e.target.value) || null })}><option value="">No escalation</option>{meta?.data.roles.map((r) => <option key={r.id} value={r.id}>Escalate → {r.name}</option>)}</Select>
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={st.isLoading}>Save workflow</Button></div>
      </form>
    </Modal>
  );
}

function SimulatorModal({ onClose }: { onClose: () => void }) {
  const { data: meta } = useGetApprovalMetaQuery();
  const [type, setType] = useState<RefType>('po');
  const [amount, setAmount] = useState('250000');
  const [project, setProject] = useState('');
  const res = useResolveWorkflowQuery({ type, amount: amount === '' ? null : Number(amount), project_id: project ? Number(project) : null });
  return (
    <Modal open onClose={onClose} title="Which workflow would apply?">
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-3">
          <Field label="Type"><Select value={type} onChange={(e) => setType(e.target.value as RefType)}>{meta?.data.types.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</Select></Field>
          <Field label="Amount (₹)"><Input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
          <Field label="Project"><Select value={project} onChange={(e) => setProject(e.target.value)}><option value="">Any</option>{meta?.data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
        </div>
        <div className="bg-[--paper] rounded-lg p-3 text-[13px]">
          {res.data?.data ? (<><div className="font-semibold mb-1">{res.data.data.name}</div>
            <ol className="space-y-0.5">{res.data.data.levels.map((l) => <li key={l.sequence}>{l.sequence}. {l.name ?? 'Level'} — <b>{l.approver}</b> <span className="text-[--steel]">({l.sla_hours} h{l.escalates_to ? `, escalates to ${l.escalates_to}` : ''})</span></li>)}</ol></>)
            : <span className="text-[--rust]">No workflow matches — requests like this cannot be submitted.</span>}
        </div>
        <div className="flex justify-end"><Button variant="secondary" onClick={onClose}>Close</Button></div>
      </div>
    </Modal>
  );
}
