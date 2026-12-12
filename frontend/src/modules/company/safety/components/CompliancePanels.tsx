import { useState, type FormEvent } from 'react';
import { toast } from 'react-toastify';
import {
  useCreateCertificationMutation,
  useCreatePpeCheckMutation,
  useCreateTrainingMutation,
  useDeleteCertificationMutation,
  useGetCertificationsQuery,
  useGetPpeChecksQuery,
  useGetTrainingsQuery,
} from '../api/safetyApi';
import type { TrainingType } from '../types/safety.types';
import {
  Badge, Button, EmptyState, ErrorState, Field, Input, LoadingState, Select,
  Table, Tbody, Td, Textarea, Th, Thead, Tr,
} from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { rtkErrorMessage } from '../../shared/utils/rtkError';
import { useSafetyPermissions } from '../hooks/useSafetyPermissions';
import { ProjectSelect } from '../../shared/components/ProjectSelect';
import { humanize, today } from './labels';

const PPE_ITEMS = ['helmet', 'safety_shoes', 'vest', 'gloves', 'harness', 'goggles', 'ear_protection', 'mask'];
const TRAINING_TYPES: TrainingType[] = ['induction', 'toolbox_talk', 'first_aid', 'fire_safety', 'working_at_height', 'equipment', 'other'];

async function submitWithToast(fn: () => Promise<unknown>, msg: string, done: () => void) {
  try {
    await fn();
    toast.success(msg);
    done();
  } catch (err) {
    toast.error(rtkErrorMessage(err));
  }
}

/* ----------------------------------- PPE ----------------------------------- */

export function PpePanel({ projectId }: { projectId?: number }) {
  const { canManageSiteSafety } = useSafetyPermissions();
  const { data, isLoading, isError } = useGetPpeChecksQuery(projectId ? { project_id: projectId } : undefined);
  const [create, { isLoading: saving }] = useCreatePpeCheckMutation();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ project_id: projectId, check_date: today(), workers_checked: 0, workers_compliant: 0, remarks: '' });
  const [missing, setMissing] = useState<Record<string, number>>({});

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const missing_items = Object.fromEntries(Object.entries(missing).filter(([, n]) => n > 0));
    submitWithToast(
      () => create({ ...form, project_id: (form.project_id ?? projectId)!, missing_items, remarks: form.remarks || undefined }).unwrap(),
      'PPE check recorded',
      () => { setOpen(false); setMissing({}); },
    );
  };

  return (
    <div className="space-y-4">
      {canManageSiteSafety && (
        <div className="flex justify-end"><Button onClick={() => setOpen(true)}>+ Record PPE check</Button></div>
      )}
      {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load PPE checks." /> : !data?.data.length ? (
        <EmptyState title="No PPE checks yet" hint="Record a daily headcount of workers wearing the required PPE." />
      ) : (
        <Table>
          <Thead><tr><Th>Date</Th><Th>Checked</Th><Th>Compliant</Th><Th>Compliance</Th><Th>Missing</Th><Th>By</Th></tr></Thead>
          <Tbody>
            {data.data.map((c) => (
              <Tr key={c.id}>
                <Td>{c.check_date}</Td>
                <Td>{c.workers_checked}</Td>
                <Td>{c.workers_compliant}</Td>
                <Td><Badge tone={c.compliance_percent >= 95 ? 'green' : c.compliance_percent >= 85 ? 'amber' : 'rust'}>{c.compliance_percent}%</Badge></Td>
                <Td className="capitalize">
                  {c.missing_items && Object.keys(c.missing_items).length
                    ? Object.entries(c.missing_items).map(([k, v]) => `${humanize(k)} ×${v}`).join(', ')
                    : '—'}
                </Td>
                <Td>{c.checker?.name ?? '—'}</Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Record PPE compliance check" width="max-w-lg">
        <form onSubmit={submit} className="space-y-4">
          {!projectId && (
            <Field label="Project"><ProjectSelect required value={form.project_id} onChange={(id) => setForm({ ...form, project_id: id })} /></Field>
          )}
          <div className="grid grid-cols-3 gap-3">
            <Field label="Date"><Input type="date" required value={form.check_date} onChange={(e) => setForm({ ...form, check_date: e.target.value })} /></Field>
            <Field label="Workers checked"><Input type="number" min={1} required value={form.workers_checked || ''} onChange={(e) => setForm({ ...form, workers_checked: Number(e.target.value) })} /></Field>
            <Field label="Fully compliant"><Input type="number" min={0} max={form.workers_checked} required value={form.workers_compliant || ''} onChange={(e) => setForm({ ...form, workers_compliant: Number(e.target.value) })} /></Field>
          </div>
          <Field label="Missing items (workers without)">
            <div className="grid grid-cols-4 gap-2">
              {PPE_ITEMS.map((item) => (
                <label key={item} className="text-xs capitalize text-[--steel]">
                  {humanize(item)}
                  <Input type="number" min={0} value={missing[item] ?? ''} onChange={(e) => setMissing({ ...missing, [item]: Number(e.target.value) })} />
                </label>
              ))}
            </div>
          </Field>
          <Field label="Remarks"><Textarea rows={2} value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} /></Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>Save</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* --------------------------------- Training --------------------------------- */

export function TrainingPanel({ projectId }: { projectId?: number }) {
  const { canManageCompliance } = useSafetyPermissions();
  const { data, isLoading, isError } = useGetTrainingsQuery(projectId ? { project_id: projectId } : undefined);
  const [create, { isLoading: saving }] = useCreateTrainingMutation();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    project_id: projectId as number | undefined, title: '', type: 'toolbox_talk' as TrainingType,
    training_date: today(), trainer: '', duration_hours: 1, topics: '', attendees: '',
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const attendees = form.attendees.split(/[\n,]/).map((n) => n.trim()).filter(Boolean).map((name) => ({ name }));
    submitWithToast(
      () => create({
        ...form,
        project_id: form.project_id ?? null,
        trainer: form.trainer || null,
        topics: form.topics || null,
        attendees,
      }).unwrap(),
      'Training recorded',
      () => setOpen(false),
    );
  };

  return (
    <div className="space-y-4">
      {canManageCompliance && <div className="flex justify-end"><Button onClick={() => setOpen(true)}>+ Record training</Button></div>}
      {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load training records." /> : !data?.data.length ? (
        <EmptyState title="No training records" hint="Log inductions and toolbox talks to build your compliance trail." />
      ) : (
        <Table>
          <Thead><tr><Th>Date</Th><Th>Title</Th><Th>Type</Th><Th>Trainer</Th><Th>Hours</Th><Th>Attendees</Th></tr></Thead>
          <Tbody>
            {data.data.map((t) => (
              <Tr key={t.id}>
                <Td>{t.training_date}</Td>
                <Td>{t.title}</Td>
                <Td className="capitalize">{humanize(t.type)}</Td>
                <Td>{t.trainer ?? '—'}</Td>
                <Td>{t.duration_hours}</Td>
                <Td>{t.attendees?.length ?? 0}</Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Record safety training" width="max-w-lg">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Project (optional)"><ProjectSelect allowAll value={form.project_id} onChange={(id) => setForm({ ...form, project_id: id })} /></Field>
          <Field label="Title"><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Type">
              <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as TrainingType })}>
                {TRAINING_TYPES.map((t) => <option key={t} value={t}>{humanize(t)}</option>)}
              </Select>
            </Field>
            <Field label="Date"><Input type="date" required value={form.training_date} onChange={(e) => setForm({ ...form, training_date: e.target.value })} /></Field>
            <Field label="Hours"><Input type="number" step="0.25" min={0.25} required value={form.duration_hours} onChange={(e) => setForm({ ...form, duration_hours: Number(e.target.value) })} /></Field>
          </div>
          <Field label="Trainer"><Input value={form.trainer} onChange={(e) => setForm({ ...form, trainer: e.target.value })} /></Field>
          <Field label="Attendees" hint="Names separated by commas or new lines">
            <Textarea rows={3} value={form.attendees} onChange={(e) => setForm({ ...form, attendees: e.target.value })} />
          </Field>
          <Field label="Topics covered"><Textarea rows={2} value={form.topics} onChange={(e) => setForm({ ...form, topics: e.target.value })} /></Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>Save</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* ------------------------------ Certifications ------------------------------ */

export function CertificationsPanel() {
  const { canManageCompliance } = useSafetyPermissions();
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const { data, isLoading, isError } = useGetCertificationsQuery({ ...(status ? { status } : {}), ...(search ? { search } : {}) });
  const [create, { isLoading: saving }] = useCreateCertificationMutation();
  const [remove] = useDeleteCertificationMutation();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ holder_name: '', certificate_name: '', issuer: '', certificate_no: '', issue_date: '', expiry_date: '' });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const blankToNull = (v: string) => v || null;
    submitWithToast(
      () => create({
        holder_name: form.holder_name,
        certificate_name: form.certificate_name,
        issuer: blankToNull(form.issuer),
        certificate_no: blankToNull(form.certificate_no),
        issue_date: blankToNull(form.issue_date),
        expiry_date: blankToNull(form.expiry_date),
      }).unwrap(),
      'Certification added',
      () => setOpen(false),
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 justify-between">
        <div className="flex gap-2">
          <Input placeholder="Search holder or certificate…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All</option>
            <option value="expiring_soon">Expiring in 30 days</option>
            <option value="expired">Expired</option>
          </Select>
        </div>
        {canManageCompliance && <Button onClick={() => setOpen(true)}>+ Add certification</Button>}
      </div>
      {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load certifications." /> : !data?.data.length ? (
        <EmptyState title="No certifications found" hint="Track operator licences, scaffold tickets and first-aid certificates." />
      ) : (
        <Table>
          <Thead><tr><Th>Holder</Th><Th>Certificate</Th><Th>Issuer</Th><Th>No.</Th><Th>Expiry</Th><Th>Status</Th><Th /></tr></Thead>
          <Tbody>
            {data.data.map((c) => (
              <Tr key={c.id}>
                <Td>{c.holder_name}</Td>
                <Td>{c.certificate_name}</Td>
                <Td>{c.issuer ?? '—'}</Td>
                <Td className="font-mono">{c.certificate_no ?? '—'}</Td>
                <Td>{c.expiry_date ?? 'No expiry'}</Td>
                <Td><Badge tone={c.status === 'expired' ? 'rust' : c.status === 'expiring_soon' ? 'amber' : 'green'}>{humanize(c.status)}</Badge></Td>
                <Td>
                  {canManageCompliance && (
                    <Button variant="danger" onClick={() => remove(c.id)}>Remove</Button>
                  )}
                </Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Add certification" width="max-w-lg">
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Holder name"><Input required value={form.holder_name} onChange={(e) => setForm({ ...form, holder_name: e.target.value })} /></Field>
            <Field label="Certificate"><Input required value={form.certificate_name} onChange={(e) => setForm({ ...form, certificate_name: e.target.value })} /></Field>
            <Field label="Issuer"><Input value={form.issuer} onChange={(e) => setForm({ ...form, issuer: e.target.value })} /></Field>
            <Field label="Certificate no."><Input value={form.certificate_no} onChange={(e) => setForm({ ...form, certificate_no: e.target.value })} /></Field>
            <Field label="Issued"><Input type="date" value={form.issue_date} onChange={(e) => setForm({ ...form, issue_date: e.target.value })} /></Field>
            <Field label="Expires"><Input type="date" value={form.expiry_date} onChange={(e) => setForm({ ...form, expiry_date: e.target.value })} /></Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>Save</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
