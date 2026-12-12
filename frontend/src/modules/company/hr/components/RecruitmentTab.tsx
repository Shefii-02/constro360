import { useState, type FormEvent } from 'react';
import {
  useDeleteCandidateMutation, useDeleteOpeningMutation, useGetCandidatesQuery, useGetLookupQuery, useGetOpeningsQuery, useHireCandidateMutation, useSaveCandidateMutation, useSaveOpeningMutation,
} from '../api/hrApi';
import type { Candidate, CandidateStage, Department, JobOpening } from '../types/hr.types';
import { Badge, Button, EmptyState, Field, Input, LoadingState, Select, StatusBadge, Textarea } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { humanize, formatMoney, today } from '../../shared/utils/format';
import { runWithToast } from '../../finance/components/shared';

const STAGES: CandidateStage[] = ['applied', 'screening', 'interview', 'offer', 'hired', 'rejected'];
const stageTone: Record<CandidateStage, string> = { applied: '#2a78d6', screening: '#eda100', interview: '#eb6834', offer: '#1baf7a', hired: '#3c8067', rejected: '#8a94a3' };

export function RecruitmentTab() {
  const openings = useGetOpeningsQuery();
  const [jobId, setJobId] = useState<number | ''>('');
  const cands = useGetCandidatesQuery(jobId ? { job_opening_id: jobId } : undefined);
  const [saveCand] = useSaveCandidateMutation();
  const [delCand] = useDeleteCandidateMutation();
  const [delJob] = useDeleteOpeningMutation();
  const [jobEdit, setJobEdit] = useState<JobOpening | 'new' | null>(null);
  const [candEdit, setCandEdit] = useState<Candidate | 'new' | null>(null);
  const [hire, setHire] = useState<Candidate | null>(null);
  const [drag, setDrag] = useState<number | null>(null);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between"><h3 className="text-[13.5px] font-semibold">Job openings</h3><Button onClick={() => setJobEdit('new')}>+ New opening</Button></div>
      {openings.isLoading ? <LoadingState /> : !openings.data?.data.length ? <EmptyState title="No job openings" hint="Create an opening, then add candidates to its pipeline." /> : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
          {openings.data.data.map((j) => (
            <div key={j.id} className={`bg-white border rounded-xl p-4 ${jobId === j.id ? 'border-[--navy]' : 'border-[--line]'}`}>
              <div className="flex items-start justify-between gap-2"><div><button className="font-semibold text-left hover:underline" onClick={() => setJobId(jobId === j.id ? '' : j.id)}>{j.title}</button><p className="text-xs text-[--steel]">{[j.department, j.location, j.experience].filter(Boolean).join(' · ')}</p></div><StatusBadge status={j.status === 'open' ? 'active' : j.status} /></div>
              <p className="text-xs text-[--steel] mt-2">{j.positions} position(s) · {j.candidates ?? 0} candidate(s)</p>
              <div className="flex flex-wrap gap-1 mt-2">{STAGES.filter((s) => j.pipeline?.[s]).map((s) => <Badge key={s} tone="neutral">{s} {j.pipeline![s]}</Badge>)}</div>
              <div className="flex gap-4 mt-3 pt-3 border-t border-[--line] text-xs">
                <button className="text-[--navy] font-medium" onClick={() => setJobEdit(j)}>Edit</button>
                <button className="text-[--navy] font-medium" onClick={() => { setJobId(j.id); setCandEdit('new'); }}>Add candidate</button>
                <button className="text-[--rust] font-medium" onClick={() => { if (confirm('Delete this opening?')) runWithToast(() => delJob(j.id).unwrap(), 'Opening deleted'); }}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between"><h3 className="text-[13.5px] font-semibold">Candidate pipeline {jobId ? `— ${openings.data?.data.find((o) => o.id === jobId)?.title}` : '(all openings)'}</h3>
        <div className="flex gap-2">{jobId !== '' && <Button variant="secondary" onClick={() => setJobId('')}>Show all</Button>}<Button variant="secondary" onClick={() => setCandEdit('new')} disabled={!openings.data?.data.length}>+ Candidate</Button></div></div>
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-6 overflow-x-auto">
        {STAGES.map((st) => {
          const list = cands.data?.data.filter((c) => c.stage === st) ?? [];
          return (
            <div key={st} className="bg-[--paper] rounded-xl p-2 min-h-[160px] min-w-[170px]"
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => { const c = cands.data?.data.find((x) => x.id === drag); if (c && c.stage !== st) { if (st === 'hired') setHire(c); else runWithToast(() => saveCand({ id: c.id, data: { stage: st } }).unwrap(), `Moved to ${st}`); } setDrag(null); }}>
              <div className="flex items-center gap-2 px-1 mb-2"><span className="w-2.5 h-2.5 rounded-full" style={{ background: stageTone[st] }} /><span className="text-xs font-semibold uppercase tracking-wide">{st}</span><span className="text-xs text-[--steel] ml-auto">{list.length}</span></div>
              <div className="space-y-2">
                {list.map((c) => (
                  <div key={c.id} draggable onDragStart={() => setDrag(c.id)} className="bg-white border border-[--line] rounded-lg p-2.5 cursor-grab text-[13px] shadow-sm">
                    <div className="flex justify-between gap-1"><button className="font-medium text-left hover:underline" onClick={() => setCandEdit(c)}>{c.name}</button>{c.rating ? <span className="text-xs text-[--amber-dark]">{'★'.repeat(c.rating)}</span> : null}</div>
                    <div className="text-xs text-[--steel] truncate">{c.opening}</div>
                    {c.experience_years != null && <div className="text-xs text-[--steel]">{Number(c.experience_years)} yr{c.expected_ctc ? ` · ${formatMoney(Number(c.expected_ctc))}` : ''}</div>}
                    <div className="flex gap-3 mt-1.5 text-[11px]">
                      {st === 'offer' && <button className="text-[--green] font-medium" onClick={() => setHire(c)}>Hire</button>}
                      {c.phone && <a className="text-[--navy]" href={`tel:${c.phone}`}>Call</a>}
                      <button className="text-[--rust]" onClick={() => { if (confirm('Delete candidate?')) runWithToast(() => delCand(c.id).unwrap(), 'Candidate deleted'); }}>✕</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-[--steel]">Drag a card to move it between stages. Dropping on “hired” creates the employee record.</p>

      {jobEdit !== null && <JobModal job={jobEdit === 'new' ? undefined : jobEdit} onClose={() => setJobEdit(null)} />}
      {candEdit !== null && <CandidateModal cand={candEdit === 'new' ? undefined : candEdit} defaultJob={jobId || undefined} openings={openings.data?.data ?? []} onClose={() => setCandEdit(null)} />}
      {hire && <HireModal cand={hire} onClose={() => setHire(null)} />}
    </div>
  );
}

function JobModal({ job, onClose }: { job?: JobOpening; onClose: () => void }) {
  const depts = (useGetLookupQuery('departments').data?.data ?? []) as unknown as Department[];
  const [save, st] = useSaveOpeningMutation();
  const [f, setF] = useState<Record<string, string>>({ title: job?.title ?? '', department_id: String(job?.department_id ?? ''), location: job?.location ?? '', positions: String(job?.positions ?? 1), experience: job?.experience ?? '', description: job?.description ?? '', status: job?.status ?? 'open' });
  const set = (k: string) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const submit = (e: FormEvent) => { e.preventDefault(); runWithToast(() => save({ id: job?.id, data: { title: f.title, department_id: f.department_id ? Number(f.department_id) : null, location: f.location || null, positions: Number(f.positions) || 1, experience: f.experience || null, description: f.description || null, status: f.status as JobOpening['status'] } }).unwrap(), 'Opening saved', onClose); };
  return (
    <Modal open onClose={onClose} title={job ? 'Edit opening' : 'New job opening'}>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Title"><Input required value={f.title} onChange={set('title')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Department"><Select value={f.department_id} onChange={set('department_id')}><option value="">—</option>{depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></Field>
          <Field label="Location"><Input value={f.location} onChange={set('location')} /></Field>
          <Field label="Positions"><Input type="number" min="1" value={f.positions} onChange={set('positions')} /></Field>
          <Field label="Experience"><Input value={f.experience} onChange={set('experience')} placeholder="3–5 years" /></Field>
        </div>
        <Field label="Status"><Select value={f.status} onChange={set('status')}><option value="open">Open</option><option value="on_hold">On hold</option><option value="closed">Closed</option></Select></Field>
        <Field label="Description"><Textarea rows={3} value={f.description} onChange={set('description')} /></Field>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={st.isLoading}>Save</Button></div>
      </form>
    </Modal>
  );
}

function CandidateModal({ cand, openings, defaultJob, onClose }: { cand?: Candidate; openings: JobOpening[]; defaultJob?: number; onClose: () => void }) {
  const [save, st] = useSaveCandidateMutation();
  const [f, setF] = useState<Record<string, string>>({ job_opening_id: String(cand?.job_opening_id ?? defaultJob ?? ''), name: cand?.name ?? '', email: cand?.email ?? '', phone: cand?.phone ?? '', source: cand?.source ?? '', experience_years: String(cand?.experience_years ?? ''), expected_ctc: String(cand?.expected_ctc ?? ''), rating: String(cand?.rating ?? ''), stage: cand?.stage ?? 'applied', notes: cand?.notes ?? '' });
  const set = (k: string) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    runWithToast(() => save({ id: cand?.id, data: { job_opening_id: Number(f.job_opening_id), name: f.name, email: f.email || null, phone: f.phone || null, source: f.source || null, experience_years: f.experience_years ? Number(f.experience_years) : null, expected_ctc: f.expected_ctc ? Number(f.expected_ctc) : null, rating: f.rating ? Number(f.rating) : null, stage: f.stage as CandidateStage, notes: f.notes || null } }).unwrap(), 'Candidate saved', onClose);
  };
  return (
    <Modal open onClose={onClose} title={cand ? 'Edit candidate' : 'Add candidate'} width="max-w-lg">
      <form onSubmit={submit} className="space-y-3">
        <Field label="Opening"><Select required value={f.job_opening_id} onChange={set('job_opening_id')}><option value="">Select…</option>{openings.map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}</Select></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Name"><Input required value={f.name} onChange={set('name')} /></Field>
          <Field label="Source"><Input value={f.source} onChange={set('source')} placeholder="Naukri, referral…" /></Field>
          <Field label="Email"><Input type="email" value={f.email} onChange={set('email')} /></Field>
          <Field label="Phone"><Input value={f.phone} onChange={set('phone')} /></Field>
          <Field label="Experience (yrs)"><Input type="number" step="0.5" min="0" value={f.experience_years} onChange={set('experience_years')} /></Field>
          <Field label="Expected CTC (₹)"><Input type="number" min="0" value={f.expected_ctc} onChange={set('expected_ctc')} /></Field>
          <Field label="Stage"><Select value={f.stage} onChange={set('stage')}>{STAGES.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}</Select></Field>
          <Field label="Rating"><Select value={f.rating} onChange={set('rating')}><option value="">—</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} ★</option>)}</Select></Field>
        </div>
        <Field label="Notes"><Textarea rows={3} value={f.notes} onChange={set('notes')} /></Field>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={st.isLoading}>Save</Button></div>
      </form>
    </Modal>
  );
}

function HireModal({ cand, onClose }: { cand: Candidate; onClose: () => void }) {
  const [hire, st] = useHireCandidateMutation();
  const [join, setJoin] = useState(today());
  const [basic, setBasic] = useState('');
  return (
    <Modal open onClose={onClose} title={`Hire ${cand.name}`}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); runWithToast(() => hire({ id: cand.id, join_date: join, basic: basic ? Number(basic) : undefined }).unwrap(), 'Hired — employee profile created', onClose); }}>
        <Field label="Joining date"><Input type="date" required value={join} onChange={(e) => setJoin(e.target.value)} /></Field>
        <Field label="Monthly basic salary (₹, optional)"><Input type="number" min="0" value={basic} onChange={(e) => setBasic(e.target.value)} /></Field>
        <p className="text-xs text-[--steel]">An employee record is created in the opening’s department. You can complete the profile afterwards.</p>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={st.isLoading}>Hire & create employee</Button></div>
      </form>
    </Modal>
  );
}
