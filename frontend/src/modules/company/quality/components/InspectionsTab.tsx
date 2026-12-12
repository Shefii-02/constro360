import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  useCompleteInspectionMutation, useDeleteInspectionMutation, useGetInspectionQuery, useGetInspectionsQuery, useGetQualityMetaQuery, useScheduleInspectionMutation,
} from '../api/qualityApi';
import type { InspectionResult, InspectionRow, InspectionType } from '../types/quality.types';
import { Badge, Button, EmptyState, ErrorState, Field, Input, LoadingState, Select, Table, Tbody, Td, Textarea, Th, Thead, Tr } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { ProjectSelect } from '../../shared/components/ProjectSelect';
import { humanize, today } from '../../shared/utils/format';
import { runWithToast } from '../../finance/components/shared';

const resTone: Record<InspectionResult, 'green' | 'amber' | 'rust'> = { pass: 'green', conditional: 'amber', fail: 'rust' };
const TYPES: { v: InspectionType; l: string }[] = [{ v: 'work', l: 'Work inspection' }, { v: 'material', l: 'Material inspection' }, { v: 'site_audit', l: 'Site quality audit' }];

export function InspectionsTab({ projectId }: { projectId?: number }) {
  const [filter, setFilter] = useState({ type: '', status: '', result: '', search: '' });
  const [page, setPage] = useState(1);
  const [pid, setPid] = useState<number | undefined>(projectId);
  const [newOpen, setNewOpen] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);
  const { data, isLoading, isError } = useGetInspectionsQuery({ project_id: projectId ?? pid, type: filter.type, status: filter.status, result: filter.result, search: filter.search, page });
  const [del] = useDeleteInspectionMutation();
  const set = (k: keyof typeof filter) => (e: { target: { value: string } }) => { setFilter({ ...filter, [k]: e.target.value }); setPage(1); };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-56"><Input placeholder="Search title, checklist, location…" value={filter.search} onChange={set('search')} /></div>
        {!projectId && <div className="w-64"><ProjectSelect allowAll value={pid} onChange={(v) => { setPid(v); setPage(1); }} /></div>}
        <Select value={filter.type} onChange={set('type')}><option value="">All types</option>{TYPES.map((t) => <option key={t.v} value={t.v}>{t.l}</option>)}</Select>
        <Select value={filter.status} onChange={set('status')}><option value="">Any status</option><option value="scheduled">Scheduled</option><option value="overdue">Overdue</option><option value="completed">Completed</option></Select>
        <Select value={filter.result} onChange={set('result')}><option value="">Any result</option><option value="pass">Pass</option><option value="conditional">Conditional</option><option value="fail">Fail</option></Select>
        <Button className="ml-auto" onClick={() => setNewOpen(true)}>+ Schedule inspection</Button>
      </div>

      {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load inspections." /> : !data?.data.length ? <EmptyState title="No inspections" hint="Schedule one from a checklist template." /> : (
        <>
          <Table>
            <Thead><tr><Th>Inspection</Th>{!projectId && <Th>Project</Th>}<Th>Type</Th><Th>Date</Th><Th>Inspector</Th><Th>Score</Th><Th>Result</Th><Th>NCRs</Th><Th /></tr></Thead>
            <Tbody>{data.data.map((i: InspectionRow) => (
              <Tr key={i.id}>
                <Td><button className="font-medium text-[--navy] hover:underline text-left" onClick={() => setOpenId(i.id)}>{i.title ?? humanize(i.type)}</button><span className="block text-xs text-[--steel]">{[i.checklist, i.location].filter(Boolean).join(' · ')}</span></Td>
                {!projectId && <Td>{i.project}</Td>}
                <Td className="capitalize">{humanize(i.type)}</Td>
                <Td className={i.overdue ? 'text-[--rust] font-medium' : ''}>{i.inspection_date.slice(0, 10)}{i.overdue ? ' · overdue' : ''}</Td>
                <Td>{i.inspector ?? '—'}</Td>
                <Td>{i.score !== null ? `${Number(i.score)}%` : '—'}</Td>
                <Td>{i.result ? <Badge tone={resTone[i.result]}>{i.result}</Badge> : <Badge tone="neutral">{i.status}</Badge>}</Td>
                <Td>{i.ncr_count || '—'}</Td>
                <Td className="space-x-3 whitespace-nowrap text-xs">
                  <button className="text-[--navy] font-medium" onClick={() => setOpenId(i.id)}>{i.status === 'completed' ? 'View' : 'Start / record'}</button>
                  {i.status !== 'completed' && <button className="text-[--rust] font-medium" onClick={() => { if (confirm('Delete this inspection?')) runWithToast(() => del(i.id).unwrap(), 'Inspection deleted'); }}>Delete</button>}
                </Td>
              </Tr>
            ))}</Tbody>
          </Table>
          {data.meta.last_page > 1 && <div className="flex justify-between text-xs text-[--steel]"><span>Page {data.meta.current_page} of {data.meta.last_page}</span><div className="flex gap-2"><Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button><Button variant="secondary" disabled={page >= data.meta.last_page} onClick={() => setPage(page + 1)}>Next</Button></div></div>}
        </>
      )}
      {newOpen && <ScheduleModal projectId={projectId} onClose={() => setNewOpen(false)} />}
      {openId !== null && <RunnerModal id={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}

function ScheduleModal({ projectId, onClose }: { projectId?: number; onClose: () => void }) {
  const { data: meta } = useGetQualityMetaQuery();
  const [schedule, st] = useScheduleInspectionMutation();
  const [f, setF] = useState({ project_id: projectId ? String(projectId) : '', type: 'work' as InspectionType, checklist_id: '', title: '', inspection_date: today(), inspector_id: '', location: '' });
  const tpls = meta?.data.checklists.filter((c) => c.type === f.type) ?? [];
  const submit = (e: FormEvent) => {
    e.preventDefault();
    runWithToast(() => schedule({ project_id: Number(f.project_id), type: f.type, checklist_id: f.checklist_id ? Number(f.checklist_id) : undefined, title: f.title || undefined, inspection_date: f.inspection_date, inspector_id: f.inspector_id ? Number(f.inspector_id) : undefined, location: f.location || undefined }).unwrap(), 'Inspection scheduled', onClose);
  };
  return (
    <Modal open onClose={onClose} title="Schedule inspection" width="max-w-lg">
      <form onSubmit={submit} className="space-y-3">
        {!projectId && <Field label="Project"><ProjectSelect required value={f.project_id ? Number(f.project_id) : undefined} onChange={(v) => setF({ ...f, project_id: v ? String(v) : '' })} /></Field>}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Type"><Select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as InspectionType, checklist_id: '' })}>{TYPES.map((t) => <option key={t.v} value={t.v}>{t.l}</option>)}</Select></Field>
          <Field label="Checklist template"><Select value={f.checklist_id} onChange={(e) => setF({ ...f, checklist_id: e.target.value })}><option value="">None (ad-hoc)</option>{tpls.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
          <Field label="Date"><Input type="date" required value={f.inspection_date} onChange={(e) => setF({ ...f, inspection_date: e.target.value })} /></Field>
          <Field label="Inspector"><Select value={f.inspector_id} onChange={(e) => setF({ ...f, inspector_id: e.target.value })}><option value="">Me</option>{meta?.data.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select></Field>
        </div>
        <Field label="Title (optional)"><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Defaults to the template name" /></Field>
        <Field label="Location / area"><Input value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} placeholder="Tower A — Slab L3" /></Field>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={st.isLoading || !f.project_id}>Schedule</Button></div>
      </form>
    </Modal>
  );
}

type ItemState = { id?: number; item_text: string; result: 'pass' | 'fail' | 'na'; remarks: string; is_mandatory: boolean; is_critical: boolean };

function RunnerModal({ id, onClose }: { id: number; onClose: () => void }) {
  const { data, isLoading, isError } = useGetInspectionQuery(id);
  const [complete, st] = useCompleteInspectionMutation();
  const [items, setItems] = useState<ItemState[] | null>(null);
  const [remarks, setRemarks] = useState('');
  const [adhoc, setAdhoc] = useState('');
  const [outcome, setOutcome] = useState<{ score: number | null; result: string; failed: number; ncr_id: number | null } | null>(null);

  const d = data?.data;
  const done = d?.status === 'completed';
  if (d && !done && items === null) {
    setItems(d.items.map((i) => ({ id: i.id, item_text: i.item_text, result: i.result, remarks: i.remarks ?? '', is_mandatory: !!i.is_mandatory, is_critical: !!i.is_critical })));
  }

  const live = (() => {
    const list = items ?? [];
    const applicable = list.filter((i) => i.result !== 'na');
    const failed = applicable.filter((i) => i.result === 'fail');
    const score = applicable.length ? Math.round((applicable.filter((i) => i.result === 'pass').length / applicable.length) * 100) : null;
    const result: InspectionResult = failed.some((i) => i.is_mandatory || i.is_critical) ? 'fail' : failed.length ? 'conditional' : 'pass';
    return { score, result, failed: failed.length, untouched: list.filter((i) => i.result === 'na').length };
  })();

  const setItem = (i: number, p: Partial<ItemState>) => setItems((l) => l && l.map((x, k) => (k === i ? { ...x, ...p } : x)));
  const submit = () => {
    if (!items) return;
    const missing = items.findIndex((i) => i.result === 'fail' && !i.remarks.trim());
    if (missing >= 0) { runWithToast(async () => { throw new Error(`Add a remark for failed item ${missing + 1}.`); }, ''); return; }
    runWithToast(async () => { const r = await complete({ id, items: items.map((i) => ({ id: i.id, item_text: i.id ? undefined : i.item_text, result: i.result, remarks: i.remarks || undefined, is_mandatory: i.is_mandatory, is_critical: i.is_critical })), remarks: remarks || undefined }).unwrap(); setOutcome(r.data); return r; }, 'Inspection recorded');
  };

  return (
    <Modal open onClose={onClose} title={d ? `${d.title ?? humanize(d.type)} — ${d.project}` : 'Inspection'} width="max-w-3xl">
      {isLoading ? <LoadingState /> : isError || !d ? <ErrorState message="Could not load this inspection." /> : outcome ? (
        <div className="text-center space-y-3 py-4">
          <div className={`mx-auto w-14 h-14 rounded-full flex items-center justify-center text-2xl text-white ${outcome.result === 'pass' ? 'bg-[--green]' : outcome.result === 'conditional' ? 'bg-[--amber-dark]' : 'bg-[--rust]'}`}>{outcome.result === 'pass' ? '✓' : outcome.result === 'conditional' ? '!' : '✕'}</div>
          <div className="font-display text-xl font-semibold capitalize">{outcome.result}{outcome.score !== null ? ` · ${outcome.score}%` : ''}</div>
          {outcome.ncr_id ? <p className="text-sm">{outcome.failed} item(s) failed — an NCR was raised automatically. Open it in the <b>NCRs</b> tab to assign corrective actions.</p> : <p className="text-sm text-[--steel]">No non-conformances.</p>}
          <Button onClick={onClose}>Done</Button>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-xs text-[--steel]">{[d.checklist, d.location, `${d.inspection_date.slice(0, 10)}`, d.inspector ? `Inspector ${d.inspector}` : null].filter(Boolean).join(' · ')}</p>
          {done ? (<>
            <div className="flex items-center gap-2">{d.result && <Badge tone={resTone[d.result]}>{d.result}</Badge>}{d.score !== null && <span className="text-sm font-medium">{Number(d.score)}%</span>}{d.ncrs.map((n) => <Badge key={n.id} tone="rust">{n.ncr_no}</Badge>)}</div>
            <ol className="divide-y divide-[--line] border border-[--line] rounded-lg bg-white">{d.items.map((i, k) => (
              <li key={i.id} className="px-3 py-2 flex gap-3 text-[13px]"><span className="text-[--steel] w-5">{k + 1}</span>
                <div className="flex-1"><span>{i.item_text}</span>{(i.is_critical || i.is_mandatory) && <Badge tone={i.is_critical ? 'rust' : 'amber'}>{i.is_critical ? 'critical' : 'mandatory'}</Badge>}{i.remarks && <div className="text-xs text-[--steel]">“{i.remarks}”</div>}</div>
                <Badge tone={i.result === 'pass' ? 'green' : i.result === 'fail' ? 'rust' : 'neutral'}>{i.result}</Badge></li>
            ))}</ol>
            {d.remarks && <p className="text-sm bg-[--paper] rounded-lg px-3 py-2">{d.remarks}</p>}
            <ul className="text-xs text-[--steel] space-y-0.5">{d.activity.map((a, i) => <li key={i}>{a.at.slice(0, 16).replace('T', ' ')} · {a.user ?? 'system'} · {humanize(a.action)}{a.remarks ? ` — ${a.remarks}` : ''}</li>)}</ul>
            {d.ncrs.length > 0 && <Link to="/quality" onClick={onClose} className="text-xs text-[--navy] font-medium">Go to NCRs →</Link>}
          </>) : (<>
            <ol className="space-y-2">{items?.map((i, k) => (
              <li key={k} className={`border rounded-lg p-3 ${i.result === 'fail' ? 'border-[--rust]/50 bg-[--rust-bg]/40' : 'border-[--line] bg-white'}`}>
                <div className="flex items-start gap-3">
                  <span className="text-xs text-[--steel] mt-1 w-5">{k + 1}</span>
                  <div className="flex-1 text-[13.5px]">{i.item_text} {i.is_critical ? <Badge tone="rust">critical</Badge> : i.is_mandatory ? <Badge tone="amber">mandatory</Badge> : null}</div>
                  <div className="inline-flex rounded-lg border border-[--line] overflow-hidden text-xs flex-shrink-0">
                    {(['pass', 'fail', 'na'] as const).map((r) => (
                      <button key={r} type="button" onClick={() => setItem(k, { result: r })}
                        className={`px-3 py-1.5 ${i.result === r ? (r === 'pass' ? 'bg-[--green] text-white' : r === 'fail' ? 'bg-[--rust] text-white' : 'bg-[--steel] text-white') : 'bg-white text-[--steel] hover:bg-[--paper]'}`}>{r === 'na' ? 'N/A' : r === 'pass' ? 'Pass' : 'Fail'}</button>
                    ))}
                  </div>
                </div>
                {i.result === 'fail' && <Input className="mt-2" placeholder="What is wrong? (required)" value={i.remarks} onChange={(e) => setItem(k, { remarks: e.target.value })} />}
              </li>
            ))}</ol>
            {!d.checklist && (
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (adhoc.trim()) { setItems((l) => [...(l ?? []), { item_text: adhoc.trim(), result: 'na', remarks: '', is_mandatory: false, is_critical: false }]); setAdhoc(''); } }}>
                <Input placeholder="Add a check item…" value={adhoc} onChange={(e) => setAdhoc(e.target.value)} /><Button type="submit" variant="secondary">Add</Button>
              </form>
            )}
            <Field label="Overall remarks"><Textarea rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} /></Field>
            <div className="flex items-center justify-between gap-3 flex-wrap sticky bottom-0 bg-white pt-3 border-t border-[--line]">
              <div className="text-sm">Live result: <Badge tone={resTone[live.result]}>{live.result}</Badge> {live.score !== null && <b className="ml-1">{live.score}%</b>}<span className="text-xs text-[--steel] ml-2">{live.failed} failed · {live.untouched} not yet marked / N/A</span></div>
              <div className="flex gap-2"><Button variant="secondary" onClick={onClose}>Close</Button><Button disabled={st.isLoading || !items?.length} onClick={submit}>Submit inspection</Button></div>
            </div>
          </>)}
        </div>
      )}
    </Modal>
  );
}
