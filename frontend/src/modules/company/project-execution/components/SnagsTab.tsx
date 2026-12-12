import { useRef, useState, type FormEvent } from 'react';
import {
  useCommentSnagMutation, useCreateSnagMutation, useDeleteSnagMutation, useGetSnagQuery, useGetSnagsQuery,
  useSetSnagStatusMutation, useUploadSnagPhotoMutation,
} from '../api/projectApi';
import { useGetStaffQuery } from '../../crm/api/leadApi';
import { SNAG_CATEGORIES, type Snag, type SnagStatus } from '../types/project.types';
import { AuthImage } from '../../mobile/components/AuthImage';
import { Badge, Button, Card, ErrorState, Input, LoadingState, Select, Textarea } from '../../shared/components/ui';
import { Drawer } from '../../shared/components/ui/drawer';
import { runWithToast } from '../../finance/components/shared';
import { useFeatureFlag } from '../../shared/hooks/useFeatureFlag';
import { humanize, today } from '../../shared/utils/format';

const PRIORITY_TONE = { low: 'neutral', medium: 'navy', high: 'amber', critical: 'rust' } as const;
const STATUS_TONE = { open: 'rust', in_progress: 'amber', fixed: 'navy', closed: 'green' } as const;
const STATUS_LABEL: Record<SnagStatus, string> = { open: 'Open', in_progress: 'In progress', fixed: 'Fixed · to verify', closed: 'Closed' };

function getPosition(): Promise<GeolocationPosition | null> {
  if (!('geolocation' in navigator)) return Promise.resolve(null);
  return new Promise((resolve) => navigator.geolocation.getCurrentPosition(resolve, () => resolve(null), { enableHighAccuracy: true, timeout: 8000 }));
}

async function photoForm(file: File, phase?: 'raised' | 'fixed') {
  const pos = await getPosition();
  const fd = new FormData();
  fd.append('file', file);
  if (phase) fd.append('phase', phase);
  if (pos) {
    fd.append('latitude', String(pos.coords.latitude));
    fd.append('longitude', String(pos.coords.longitude));
    fd.append('accuracy_m', String(Math.round(pos.coords.accuracy)));
  }
  return fd;
}

function SnagDetail({ id, canEdit, onDeleted }: { id: number; canEdit: boolean; onDeleted: () => void }) {
  const { data: s, isLoading, isError } = useGetSnagQuery(id);
  const [setStatus] = useSetSnagStatusMutation();
  const [comment] = useCommentSnagMutation();
  const [upload, { isLoading: uploading }] = useUploadSnagPhotoMutation();
  const [remove] = useDeleteSnagMutation();
  const [note, setNote] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  if (isLoading) return <LoadingState />;
  if (isError || !s) return <ErrorState message="Could not load this snag." />;

  const move = (status: SnagStatus, label: string, needNote = false) => {
    let n: string | undefined;
    if (needNote) {
      n = window.prompt(`${label} — add a note`)?.trim();
      if (!n) return;
    }
    return runWithToast(() => setStatus({ id, status, note: n }).unwrap(), label);
  };

  return (
    <div className="space-y-4 text-sm text-[--ink]">
      <div className="flex flex-wrap gap-2 items-center">
        <Badge tone={STATUS_TONE[s.status]}>{STATUS_LABEL[s.status]}</Badge>
        <Badge tone={PRIORITY_TONE[s.priority]}>{s.priority}</Badge>
        <Badge tone="neutral">{humanize(s.category)}</Badge>
        {s.is_overdue && <Badge tone="rust">Overdue</Badge>}
      </div>
      <dl className="grid grid-cols-2 gap-3">
        <div><dt className="text-xs text-[--steel]">Location</dt><dd>{s.location ?? '—'}</dd></div>
        <div><dt className="text-xs text-[--steel]">Assigned to</dt><dd>{s.assignee?.name ?? 'Unassigned'}</dd></div>
        <div><dt className="text-xs text-[--steel]">Due</dt><dd>{s.due_date ?? '—'}</dd></div>
        <div><dt className="text-xs text-[--steel]">Raised by</dt><dd>{s.raised_by?.name ?? '—'}</dd></div>
      </dl>
      {s.description && <p className="whitespace-pre-wrap">{s.description}</p>}

      {canEdit && (
        <div className="flex flex-wrap gap-2">
          {s.status === 'open' && <Button variant="secondary" onClick={() => move('in_progress', 'Marked in progress')}>Start fixing</Button>}
          {(s.status === 'open' || s.status === 'in_progress') && <Button variant="primary" onClick={() => move('fixed', 'Marked fixed')}>Mark fixed</Button>}
          {s.status === 'fixed' && <Button variant="primary" onClick={() => move('closed', 'Snag closed')}>Verify &amp; close</Button>}
          {(s.status === 'fixed' || s.status === 'closed' || s.status === 'in_progress') && <Button variant="secondary" onClick={() => move('open', 'Snag reopened', true)}>Reopen</Button>}
        </div>
      )}

      <section>
        <div className="flex items-center justify-between mb-1">
          <h4 className="text-xs font-semibold text-[--steel] uppercase">Photos</h4>
          {canEdit && (
            <>
              <input
                ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" aria-label="Add snag photo"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (!f) return;
                  const form = await photoForm(f, s.status === 'open' || s.status === 'in_progress' ? 'raised' : 'fixed');
                  await runWithToast(() => upload({ id, form }).unwrap(), 'Photo added');
                }}
              />
              <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()} className="text-xs text-[--navy] hover:underline">{uploading ? 'Uploading…' : '+ Add photo'}</button>
            </>
          )}
        </div>
        {s.media?.length ? (
          <div className="grid grid-cols-2 gap-2">
            {s.media.map((m) => (
              <figure key={m.id} className="space-y-1">
                <AuthImage src={m.url} alt={m.phase === 'fixed' ? 'After fix' : 'Before fix'} className="h-32 w-full object-cover rounded-lg border border-[--line]" />
                <figcaption className="text-[11px] text-[--steel]">
                  {m.phase === 'fixed' ? 'After' : 'Before'}{m.captured_at ? ` · ${new Date(m.captured_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}` : ''}
                  {m.latitude != null && m.longitude != null && <> · <a className="text-[--navy] hover:underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${m.latitude},${m.longitude}`}>📍 map</a></>}
                </figcaption>
              </figure>
            ))}
          </div>
        ) : <p className="text-xs text-[--steel]">No photos yet.</p>}
      </section>

      <section>
        <h4 className="text-xs font-semibold text-[--steel] uppercase mb-1">History</h4>
        <ul className="space-y-2">
          {s.events?.map((e) => (
            <li key={e.id} className="text-xs border-l-2 border-[--line] pl-3">
              <div className="text-[--steel]">{e.user ?? 'System'} · {new Date(e.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</div>
              <div>
                {e.action === 'raised' && 'Raised the snag'}
                {e.action === 'status' && `Changed status: ${humanize(e.from_status)} → ${humanize(e.to_status)}`}
                {e.action === 'assigned' && `Assigned to ${e.note}`}
                {e.action === 'comment' && e.note}
                {e.action === 'status' && e.note ? ` — “${e.note}”` : ''}
              </div>
            </li>
          ))}
        </ul>
        {canEdit && (
          <form className="flex gap-2 mt-3" onSubmit={async (ev) => { ev.preventDefault(); if (!note.trim()) return; await runWithToast(() => comment({ id, note: note.trim() }).unwrap(), 'Comment added', () => setNote('')); }}>
            <Input aria-label="Add a comment" placeholder="Add a comment" value={note} onChange={(e) => setNote(e.target.value)} />
            <Button type="submit" variant="secondary" disabled={!note.trim()}>Post</Button>
          </form>
        )}
      </section>

      {canEdit && s.status === 'open' && (
        <Button variant="danger" onClick={() => { if (confirm('Delete this snag?')) runWithToast(() => remove(id).unwrap(), 'Snag deleted', onDeleted); }}>Delete snag</Button>
      )}
    </div>
  );
}

export function SnagsTab({ projectId }: { projectId: number }) {
  const canCreate = useFeatureFlag('PROJECT_EXECUTION', 'PROJECT_EXECUTION.TASK_COLLABORATION', 'PROJECT_EXECUTION.TASK_COLLABORATION.create');
  const canEdit = useFeatureFlag('PROJECT_EXECUTION', 'PROJECT_EXECUTION.TASK_COLLABORATION', 'PROJECT_EXECUTION.TASK_COLLABORATION.edit');
  const [filters, setFilters] = useState<{ status?: string; priority?: string; search?: string; overdue?: boolean; page: number }>({ status: 'active', page: 1 });
  const { data, isLoading, isError } = useGetSnagsQuery({ projectId, ...filters });
  const { data: staff } = useGetStaffQuery(undefined, { skip: !canCreate });
  const [create, { isLoading: creating }] = useCreateSnagMutation();
  const [uploadPhoto] = useUploadSnagPhotoMutation();
  const [showForm, setShowForm] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);
  const [form, setForm] = useState({ title: '', location: '', category: 'other', priority: 'medium', assigned_to: 0, due_date: '', description: '' });
  const [photo, setPhoto] = useState<File | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    await runWithToast(async () => {
      const snag = await create({ projectId, title: form.title.trim(), location: form.location || undefined, category: form.category, priority: form.priority, assigned_to: form.assigned_to || undefined, due_date: form.due_date || undefined, description: form.description || undefined }).unwrap();
      if (photo) await uploadPhoto({ id: snag.id, form: await photoForm(photo, 'raised') }).unwrap();
    }, 'Snag raised', () => {
      setForm({ title: '', location: '', category: 'other', priority: 'medium', assigned_to: 0, due_date: '', description: '' });
      setPhoto(null);
      setShowForm(false);
    });
  }

  const chip = (label: string, count: number | undefined, patch: Partial<typeof filters>, tone: string) => (
    <button
      type="button"
      onClick={() => setFilters({ page: 1, ...patch })}
      className={`px-3 py-2 rounded-lg border text-left min-w-[96px] ${tone} ${JSON.stringify({ s: filters.status, o: filters.overdue, p: filters.priority }) === JSON.stringify({ s: patch.status, o: patch.overdue, p: patch.priority }) ? 'ring-2 ring-[--navy]/30' : ''}`}
    >
      <div className="text-lg font-semibold">{count ?? 0}</div>
      <div className="text-[11px] uppercase tracking-wide">{label}</div>
    </button>
  );

  const sm = data?.summary;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {chip('Open', sm?.open, { status: 'open' }, 'bg-white border-[--line] text-[--rust]')}
        {chip('In progress', sm?.in_progress, { status: 'in_progress' }, 'bg-white border-[--line] text-[--amber]')}
        {chip('To verify', sm?.fixed, { status: 'fixed' }, 'bg-white border-[--line] text-[--navy]')}
        {chip('Closed', sm?.closed, { status: 'closed' }, 'bg-white border-[--line] text-[--green]')}
        {chip('Overdue', sm?.overdue, { overdue: true }, 'bg-white border-[--line] text-[--rust]')}
        {chip('Critical open', sm?.critical_open, { status: 'active', priority: 'critical' }, 'bg-white border-[--line] text-[--rust]')}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="w-56"><Input aria-label="Search snags" placeholder="Search title or location" value={filters.search ?? ''} onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined, page: 1 })} /></div>
        <div className="w-40">
          <Select aria-label="Status filter" value={filters.overdue ? 'overdue' : filters.status ?? ''} onChange={(e) => { const v = e.target.value; setFilters({ ...filters, page: 1, overdue: v === 'overdue' ? true : undefined, status: v === 'overdue' ? undefined : v || undefined }); }}>
            <option value="active">Not closed</option><option value="">All</option><option value="open">Open</option><option value="in_progress">In progress</option><option value="fixed">To verify</option><option value="closed">Closed</option><option value="overdue">Overdue</option>
          </Select>
        </div>
        <div className="w-36">
          <Select aria-label="Priority filter" value={filters.priority ?? ''} onChange={(e) => setFilters({ ...filters, priority: e.target.value || undefined, page: 1 })}>
            <option value="">Any priority</option><option value="critical">Critical</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
          </Select>
        </div>
        {canCreate && <div className="ml-auto"><Button variant={showForm ? 'secondary' : 'primary'} onClick={() => setShowForm((v) => !v)}>{showForm ? 'Close' : 'Raise snag'}</Button></div>}
      </div>

      {showForm && canCreate && (
        <Card>
          <form onSubmit={submit} className="p-4 grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2"><Input aria-label="Title" placeholder="What is wrong? e.g. Crack in plaster" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
            <Input aria-label="Location" placeholder="Location (block / floor / room)" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            <Select aria-label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{SNAG_CATEGORIES.map((c) => <option key={c} value={c}>{humanize(c)}</option>)}</Select>
            <Select aria-label="Priority" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></Select>
            <Select aria-label="Assign to" value={form.assigned_to || ''} onChange={(e) => setForm({ ...form, assigned_to: Number(e.target.value) })}><option value="">Unassigned</option>{staff?.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select>
            <Input aria-label="Due date" type="date" min={today()} value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
            <div><input aria-label="Photo" type="file" accept="image/*" capture="environment" className="text-sm" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} /></div>
            <div className="sm:col-span-2"><Textarea aria-label="Description" rows={2} placeholder="Details (optional)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div className="sm:col-span-2"><Button type="submit" variant="primary" disabled={creating || !form.title.trim()}>{creating ? 'Saving…' : 'Raise snag'}</Button></div>
          </form>
        </Card>
      )}

      {isLoading ? <LoadingState label="Loading snags…" /> : isError || !data ? <ErrorState message="Could not load snags." /> : !data.data.length ? (
        <div className="p-6 text-sm text-[--steel] bg-white border border-[--line] rounded-xl">No snags match these filters.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse bg-white border border-[--line] rounded-xl min-w-[720px]">
            <thead>
              <tr className="text-left bg-[--paper] text-[13px] text-[--ink]">
                <th className="py-3 px-3">Code</th><th className="py-3 pr-3">Snag</th><th className="py-3 pr-3">Location</th><th className="py-3 pr-3">Priority</th><th className="py-3 pr-3">Status</th><th className="py-3 pr-3">Assigned</th><th className="py-3 pr-3">Due</th><th className="py-3 pr-3">📷</th>
              </tr>
            </thead>
            <tbody>
              {data.data.map((s: Snag) => (
                <tr key={s.id} onClick={() => setOpenId(s.id)} className="border-t border-[--line] text-[13px] text-[--ink] hover:bg-[--paper] cursor-pointer">
                  <td className="py-2 px-3 whitespace-nowrap">{s.code}</td>
                  <td className="py-2 pr-3">{s.title}</td>
                  <td className="py-2 pr-3">{s.location ?? '—'}</td>
                  <td className="py-2 pr-3"><Badge tone={PRIORITY_TONE[s.priority]}>{s.priority}</Badge></td>
                  <td className="py-2 pr-3"><Badge tone={STATUS_TONE[s.status]}>{STATUS_LABEL[s.status]}</Badge></td>
                  <td className="py-2 pr-3">{s.assignee?.name ?? '—'}</td>
                  <td className={`py-2 pr-3 ${s.is_overdue ? 'text-[--rust] font-medium' : ''}`}>{s.due_date ?? '—'}</td>
                  <td className="py-2 pr-3">{s.media_count ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.meta.last_page > 1 && (
            <div className="flex items-center justify-end gap-3 pt-3 text-sm">
              <Button variant="secondary" disabled={filters.page <= 1} onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>Previous</Button>
              <span className="text-[--steel]">Page {data.meta.current_page} of {data.meta.last_page}</span>
              <Button variant="secondary" disabled={filters.page >= data.meta.last_page} onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>Next</Button>
            </div>
          )}
        </div>
      )}

      <Drawer open={openId !== null} onClose={() => setOpenId(null)} title={openId ? (data?.data.find((s) => s.id === openId)?.title ?? 'Snag') : 'Snag'} widthClassName="w-full sm:w-[520px]">
        {openId !== null && <SnagDetail id={openId} canEdit={canEdit} onDeleted={() => setOpenId(null)} />}
      </Drawer>
    </div>
  );
}
