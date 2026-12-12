import { useState, type FormEvent } from 'react';
import {
  useAddHandoverItemMutation, useCreateHandoverMutation, useDeleteHandoverItemMutation, useDeleteHandoverMutation,
  useGetHandoverQuery, useGetHandoversQuery, useSignOffHandoverMutation, useUpdateHandoverItemMutation,
} from '../api/projectApi';
import { Badge, Button, Card, ErrorState, Input, LoadingState } from '../../shared/components/ui';
import { runWithToast } from '../../finance/components/shared';
import { useFeatureFlag } from '../../shared/hooks/useFeatureFlag';

function Progress({ done, total }: { done: number; total: number }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className="flex items-center gap-2 min-w-[140px]">
      <div className="flex-1 h-2 rounded-full bg-[--paper] border border-[--line] overflow-hidden"><div className="h-full bg-[--green]" style={{ width: `${pct}%` }} /></div>
      <span className="text-xs text-[--steel] whitespace-nowrap">{done}/{total}</span>
    </div>
  );
}

function ChecklistDetail({ id, onClose, onDeleted }: { id: number; onClose: () => void; onDeleted: () => void }) {
  const canEdit = useFeatureFlag('PROJECT_EXECUTION', 'PROJECT_EXECUTION.TASK_COLLABORATION', 'PROJECT_EXECUTION.TASK_COLLABORATION.edit');
  const canSign = useFeatureFlag('PROJECT_EXECUTION', 'PROJECT_EXECUTION.PROGRESS_MONITORING', 'PROJECT_EXECUTION.PROGRESS_MONITORING.edit');
  const { data: h, isLoading, isError } = useGetHandoverQuery(id);
  const [updateItem] = useUpdateHandoverItemMutation();
  const [addItem] = useAddHandoverItemMutation();
  const [deleteItem] = useDeleteHandoverItemMutation();
  const [signOff, signState] = useSignOffHandoverMutation();
  const [removeList] = useDeleteHandoverMutation();
  const [newItem, setNewItem] = useState({ section: '', title: '' });
  const [sign, setSign] = useState({ name: '', remarks: '' });

  if (isLoading) return <LoadingState label="Loading checklist…" />;
  if (isError || !h) return <ErrorState message="Could not load this checklist." />;

  const locked = h.status === 'signed_off';
  const sections = [...new Set(h.items.map((i) => i.section))];
  const allDone = h.items.length > 0 && h.done_count === h.items_count;
  const ready = allDone && h.open_snags === 0;

  async function add(e: FormEvent) {
    e.preventDefault();
    await runWithToast(() => addItem({ handoverId: id, section: newItem.section.trim(), title: newItem.title.trim() }).unwrap(), 'Item added', () => setNewItem({ ...newItem, title: '' }));
  }

  const signError = (signState.error as { data?: { errors?: Record<string, string[]> } } | undefined)?.data?.errors?.signed_off_by_name?.[0];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={onClose} className="text-sm text-[--navy] hover:underline">← All checklists</button>
        <h3 className="font-display text-[15px] font-semibold text-[--ink]">{h.name}</h3>
        <Badge tone={locked ? 'green' : 'amber'}>{locked ? 'Signed off' : 'In progress'}</Badge>
        <div className="ml-auto"><Progress done={h.done_count} total={h.items_count} /></div>
      </div>

      {locked && (
        <div className="p-3 rounded-lg bg-[--green-bg] text-sm text-[--ink]">
          Signed off by <strong>{h.signed_off_by_name}</strong> on {h.signed_off_at ? new Date(h.signed_off_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : ''}.{h.remarks ? ` “${h.remarks}”` : ''}
        </div>
      )}
      {!locked && h.open_snags > 0 && (
        <div className="p-3 rounded-lg bg-[--amber-bg] text-sm text-[--ink]">{h.open_snags} snag{h.open_snags > 1 ? 's are' : ' is'} not closed yet. Close {h.open_snags > 1 ? 'them' : 'it'} before sign-off.</div>
      )}

      {sections.map((sec) => (
        <Card key={sec}>
          <div className="px-4 py-2 border-b border-[--line] text-xs font-semibold uppercase tracking-wide text-[--steel]">{sec}</div>
          <ul className="divide-y divide-[--line]">
            {h.items.filter((i) => i.section === sec).map((i) => (
              <li key={i.id} className="flex items-center gap-3 px-4 py-2 text-sm">
                <input
                  type="checkbox" id={`hi-${i.id}`} checked={i.is_done} disabled={locked || !canEdit}
                  onChange={(e) => runWithToast(() => updateItem({ handoverId: id, itemId: i.id, payload: { is_done: e.target.checked } }).unwrap(), e.target.checked ? 'Ticked off' : 'Unticked')}
                />
                <label htmlFor={`hi-${i.id}`} className={`flex-1 ${i.is_done ? 'line-through text-[--steel]' : 'text-[--ink]'}`}>{i.title}</label>
                {i.done_at && <span className="text-[11px] text-[--steel]">{new Date(i.done_at).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}</span>}
                {!locked && canEdit && <button type="button" aria-label={`Remove ${i.title}`} onClick={() => runWithToast(() => deleteItem({ handoverId: id, itemId: i.id }).unwrap(), 'Item removed')} className="text-[--rust] px-1">✕</button>}
              </li>
            ))}
          </ul>
        </Card>
      ))}

      {!locked && canEdit && (
        <form onSubmit={add} className="grid gap-2 sm:grid-cols-[180px_1fr_auto] items-end">
          <Input aria-label="Section" list="handover-sections" placeholder="Section" required value={newItem.section} onChange={(e) => setNewItem({ ...newItem, section: e.target.value })} />
          <datalist id="handover-sections">{sections.map((s) => <option key={s} value={s} />)}</datalist>
          <Input aria-label="New item" placeholder="Add a checklist item" required value={newItem.title} onChange={(e) => setNewItem({ ...newItem, title: e.target.value })} />
          <Button type="submit" variant="secondary">Add item</Button>
        </form>
      )}

      {!locked && canSign && (
        <Card>
          <form
            className="p-4 space-y-3"
            onSubmit={async (e) => { e.preventDefault(); await runWithToast(() => signOff({ handoverId: id, signed_off_by_name: sign.name.trim(), remarks: sign.remarks || undefined }).unwrap(), 'Handover signed off'); }}
          >
            <h4 className="font-display text-sm font-semibold text-[--ink]">Client sign-off</h4>
            <div className="grid gap-2 sm:grid-cols-2">
              <Input aria-label="Accepted by" placeholder="Accepted by (client representative)" required value={sign.name} onChange={(e) => setSign({ ...sign, name: e.target.value })} />
              <Input aria-label="Remarks" placeholder="Remarks (optional)" value={sign.remarks} onChange={(e) => setSign({ ...sign, remarks: e.target.value })} />
            </div>
            {signError && <p className="text-sm text-[--rust]">{signError}</p>}
            <div className="flex items-center gap-3">
              <Button type="submit" variant="primary" disabled={!sign.name.trim() || signState.isLoading}>Sign off handover</Button>
              {!ready && <span className="text-xs text-[--steel]">Needs every item ticked and every snag closed.</span>}
            </div>
          </form>
        </Card>
      )}

      {!locked && canEdit && (
        <Button variant="danger" onClick={() => { if (confirm('Delete this checklist?')) runWithToast(() => removeList(id).unwrap(), 'Checklist deleted', onDeleted); }}>Delete checklist</Button>
      )}
    </div>
  );
}

export function HandoverTab({ projectId }: { projectId: number }) {
  const canEdit = useFeatureFlag('PROJECT_EXECUTION', 'PROJECT_EXECUTION.TASK_COLLABORATION', 'PROJECT_EXECUTION.TASK_COLLABORATION.edit');
  const { data, isLoading, isError } = useGetHandoversQuery(projectId);
  const [create] = useCreateHandoverMutation();
  const [openId, setOpenId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [template, setTemplate] = useState(true);

  if (isLoading) return <LoadingState label="Loading handover…" />;
  if (isError || !data) return <ErrorState message="Could not load handover checklists." />;
  if (openId !== null) return <ChecklistDetail id={openId} onClose={() => setOpenId(null)} onDeleted={() => setOpenId(null)} />;

  return (
    <div className="space-y-4">
      {canEdit && (
        <Card>
          <form
            className="p-4 grid gap-3 sm:grid-cols-[1fr_auto_auto] items-end"
            onSubmit={async (e) => { e.preventDefault(); await runWithToast(async () => { const h = await create({ projectId, name: name.trim(), use_template: template }).unwrap(); setOpenId(h.id); }, 'Checklist created', () => setName('')); }}
          >
            <Input aria-label="Checklist name" placeholder="e.g. Block A final handover" required value={name} onChange={(e) => setName(e.target.value)} />
            <label className="flex items-center gap-2 text-sm text-[--ink]"><input type="checkbox" checked={template} onChange={(e) => setTemplate(e.target.checked)} />Start from standard list</label>
            <Button type="submit" variant="secondary" disabled={!name.trim()}>New checklist</Button>
          </form>
        </Card>
      )}
      {data.open_snags > 0 && <p className="text-sm text-[--amber]">{data.open_snags} snag{data.open_snags > 1 ? 's' : ''} still open on this project — they block sign-off.</p>}

      {!data.data.length ? (
        <div className="p-6 text-sm text-[--steel] bg-white border border-[--line] rounded-xl">No handover checklists yet.</div>
      ) : (
        <div className="bg-white border border-[--line] rounded-xl divide-y divide-[--line]">
          {data.data.map((h) => (
            <button key={h.id} type="button" onClick={() => setOpenId(h.id)} className="w-full flex flex-wrap items-center gap-3 px-4 py-3 text-sm text-left hover:bg-[--paper]">
              <span className="flex-1 font-medium text-[--ink]">{h.name}</span>
              <Badge tone={h.status === 'signed_off' ? 'green' : 'amber'}>{h.status === 'signed_off' ? 'Signed off' : 'In progress'}</Badge>
              <Progress done={h.done_count} total={h.items_count} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
