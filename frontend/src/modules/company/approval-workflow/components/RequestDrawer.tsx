import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useActOnApprovalMutation, useCancelApprovalMutation, useCommentOnApprovalMutation, useGetApprovalRequestQuery, useRemindApprovalMutation } from '../api/approvalApi';
import { Badge, Button, ErrorState, Field, LoadingState, StatusBadge, Textarea } from '../../shared/components/ui';
import { Drawer } from '../../shared/components/ui/drawer';
import { formatMoney } from '../../shared/utils/format';
import { runWithToast } from '../../finance/components/shared';

const stateStyle = { approved: 'bg-[--green] text-white', rejected: 'bg-[--rust] text-white', current: 'bg-[--amber] text-white', skipped: 'bg-[--steel-light] text-white', upcoming: 'bg-white border border-[--line] text-[--steel]' } as const;
const actionIcon: Record<string, string> = { submitted: '📤', approved: '✅', rejected: '❌', escalated: '⚠️', reminded: '🔔', commented: '💬', cancelled: '🚫' };
const dt = (v: string) => new Date(v.replace(' ', 'T')).toLocaleString();

export function RequestDrawer({ id, onClose }: { id: number | null; onClose: () => void }) {
  return (
    <Drawer open={id !== null} onClose={onClose} title="Approval request" widthClassName="w-full sm:w-[560px]">
      {id !== null && <Body id={id} onClose={onClose} />}
    </Drawer>
  );
}

function Body({ id, onClose }: { id: number; onClose: () => void }) {
  const { data, isLoading, isError } = useGetApprovalRequestQuery(id);
  const [act, actState] = useActOnApprovalMutation();
  const [comment] = useCommentOnApprovalMutation();
  const [cancel] = useCancelApprovalMutation();
  const [remind] = useRemindApprovalMutation();
  const [remarks, setRemarks] = useState('');
  const [note, setNote] = useState('');

  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState message="You are not part of this approval, or it no longer exists." />;
  const r = data.data;
  const open = r.status === 'pending' || r.status === 'escalated';

  const decide = (action: 'approved' | 'rejected') => {
    if (action === 'rejected' && !remarks.trim()) { runWithToast(async () => { throw new Error('Please give a reason for rejecting.'); }, ''); return; }
    runWithToast(() => act({ id, action, remarks: remarks || undefined }).unwrap(), action === 'approved' ? 'Approved' : 'Rejected', () => { setRemarks(''); });
  };

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center gap-2 flex-wrap"><Badge tone="navy">{r.type_label}</Badge><StatusBadge status={r.status === 'escalated' ? 'pending' : r.status} />{r.escalated && <Badge tone="amber">⚠ escalated</Badge>}{r.overdue && <Badge tone="rust">overdue</Badge>}</div>
        <h3 className="font-display text-lg font-semibold mt-2">{r.title}</h3>
        {r.amount !== null && <p className="text-2xl font-display font-bold mt-1">{formatMoney(r.amount)}</p>}
        <p className="text-xs text-[--steel] mt-1">By {r.requester} · {r.project ?? 'no project'} · {dt(r.created_at)}{open && r.waiting ? ` · waiting ${r.waiting}` : ''}</p>
        {r.reason && <p className="text-sm mt-2 bg-[--paper] rounded-lg px-3 py-2">“{r.reason}”</p>}
      </div>

      {r.entity && (
        <div className="border border-[--line] rounded-lg divide-y divide-[--line] bg-white">
          {r.entity.lines.map(([k, v]) => <div key={k} className="flex justify-between gap-3 px-3 py-2 text-[13px]"><span className="text-[--steel]">{k}</span><span className="text-right">{v}</span></div>)}
          <div className="px-3 py-2 text-xs"><Link to={r.entity.link} className="text-[--navy] font-medium hover:underline">Open the record →</Link></div>
        </div>
      )}

      <div>
        <h4 className="text-[12px] font-mono uppercase tracking-wide text-[--steel] mb-2">Approval path · {r.workflow?.name}</h4>
        <ol className="space-y-2">
          {r.levels.map((l) => (
            <li key={l.sequence} className="flex gap-3">
              <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0 ${stateStyle[l.state]}`}>{l.state === 'approved' ? '✓' : l.state === 'rejected' ? '✕' : l.sequence}</span>
              <div className="text-[13px] min-w-0">
                <div className="font-medium">{l.name} <span className="text-[--steel] font-normal">· {l.approver}</span></div>
                {l.acted_by && <div className="text-xs text-[--steel]">{l.state === 'approved' ? 'Approved' : 'Rejected'} by {l.acted_by}{l.acted_at ? ` · ${dt(l.acted_at)}` : ''}{l.remarks ? ` — “${l.remarks}”` : ''}</div>}
                {l.state === 'current' && <div className="text-xs text-[--amber-dark]">Waiting on {l.eligible?.length ? l.eligible.join(', ') : 'no assigned approver (Super Admin can decide)'} · SLA {l.sla_hours} h</div>}
              </div>
            </li>
          ))}
        </ol>
      </div>

      {r.can_act && open && (
        <div className="border border-[--navy]/30 bg-[#f3f6fa] rounded-xl p-4 space-y-3">
          <div className="text-sm font-medium">Your decision</div>
          <Field label="Remarks (required to reject)"><Textarea rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Add a note for the requester…" /></Field>
          <div className="flex gap-2"><Button disabled={actState.isLoading} onClick={() => decide('approved')}>Approve</Button><Button variant="danger" disabled={actState.isLoading} onClick={() => decide('rejected')}>Reject</Button></div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {r.can_remind && <Button variant="secondary" onClick={() => runWithToast(() => remind(id).unwrap(), 'Approvers reminded')}>Send reminder</Button>}
        {r.can_cancel && <Button variant="secondary" onClick={() => { if (confirm('Cancel this approval request?')) runWithToast(() => cancel({ id }).unwrap(), 'Request cancelled', onClose); }}>Cancel request</Button>}
      </div>

      <div>
        <h4 className="text-[12px] font-mono uppercase tracking-wide text-[--steel] mb-2">History</h4>
        <ul className="space-y-2">
          {r.timeline.map((t, i) => (
            <li key={i} className="text-[13px] flex gap-2"><span>{actionIcon[t.action] ?? '•'}</span>
              <div><span className="font-medium capitalize">{t.system ? 'System' : t.actor}</span> {t.action}{t.channel === 'email' ? ' (via email)' : ''}{t.remarks ? <span className="text-[--steel]"> — {t.remarks}</span> : null}<div className="text-xs text-[--steel]">{dt(t.at)}</div></div></li>
          ))}
        </ul>
        <form className="flex gap-2 mt-3" onSubmit={(e) => { e.preventDefault(); if (note.trim()) runWithToast(() => comment({ id, text: note }).unwrap(), 'Comment added', () => setNote('')); }}>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a comment…" className="flex-1 border border-[--line] rounded-lg px-3 py-2 text-sm outline-none focus:border-[--navy]" />
          <Button type="submit" variant="secondary" disabled={!note.trim()}>Post</Button>
        </form>
      </div>
    </div>
  );
}
