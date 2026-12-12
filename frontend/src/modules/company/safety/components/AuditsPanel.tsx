import { useState, type FormEvent } from 'react';
import { toast } from 'react-toastify';
import {
  useCompleteAuditMutation,
  useCreateChecklistMutation,
  useGetAuditsQuery,
  useGetChecklistsQuery,
  useScheduleAuditMutation,
} from '../api/safetyApi';
import type { AuditItemResult, AuditResultRow, AuditType, ChecklistCategory, SafetyAudit } from '../types/safety.types';
import {
  Badge, Button, EmptyState, ErrorState, Field, Input, LoadingState, Select, StatusBadge,
  Table, Tbody, Td, Textarea, Th, Thead, Tr,
} from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { rtkErrorMessage } from '../../shared/utils/rtkError';
import { useSafetyPermissions } from '../hooks/useSafetyPermissions';
import { ProjectSelect } from '../../shared/components/ProjectSelect';
import { humanize, today } from './labels';

const AUDIT_TYPES: AuditType[] = ['daily_checklist', 'weekly_audit', 'monthly_audit', 'external_audit'];
const CATEGORIES: ChecklistCategory[] = [
  'general', 'scaffolding', 'excavation', 'electrical', 'working_at_height', 'fire', 'ppe', 'housekeeping', 'machinery',
];

function ChecklistModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data } = useGetChecklistsQuery(undefined, { skip: !open });
  const [create, { isLoading }] = useCreateChecklistMutation();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ChecklistCategory>('general');
  const [items, setItems] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const list = items.split('\n').map((s) => s.trim()).filter(Boolean);
    try {
      await create({ name, category, items: list }).unwrap();
      toast.success('Checklist template saved');
      setName('');
      setItems('');
    } catch (err) {
      toast.error(rtkErrorMessage(err));
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Safety checklist templates" width="max-w-2xl">
      <div className="space-y-5">
        <ul className="divide-y divide-[--line] max-h-56 overflow-y-auto border border-[--line] rounded-lg">
          {data?.data.length ? (
            data.data.map((c) => (
              <li key={c.id} className="px-3 py-2 text-sm flex justify-between">
                <span>{c.name}</span>
                <span className="text-[--steel] capitalize">{humanize(c.category)} · {c.items.length} items</span>
              </li>
            ))
          ) : (
            <li className="px-3 py-4 text-sm text-[--steel]">No templates yet.</li>
          )}
        </ul>
        <form onSubmit={submit} className="space-y-3 border-t border-[--line] pt-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Template name">
              <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Scaffolding daily check" />
            </Field>
            <Field label="Category">
              <Select value={category} onChange={(e) => setCategory(e.target.value as ChecklistCategory)}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{humanize(c)}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Items" hint="One check per line">
            <Textarea required rows={5} value={items} onChange={(e) => setItems(e.target.value)} />
          </Field>
          <div className="flex justify-end">
            <Button type="submit" disabled={isLoading}>Add template</Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

function ScheduleAuditModal({ open, onClose, projectId }: { open: boolean; onClose: () => void; projectId?: number }) {
  const { data: checklists } = useGetChecklistsQuery(undefined, { skip: !open });
  const [schedule, { isLoading }] = useScheduleAuditMutation();
  const [form, setForm] = useState({ project_id: projectId, safety_checklist_id: undefined as number | undefined, type: 'daily_checklist' as AuditType, audit_date: today() });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await schedule({ ...form, project_id: (form.project_id ?? projectId)! }).unwrap();
      toast.success('Audit scheduled');
      onClose();
    } catch (err) {
      toast.error(rtkErrorMessage(err));
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Schedule safety audit">
      <form onSubmit={submit} className="space-y-4">
        {!projectId && (
          <Field label="Project">
            <ProjectSelect required value={form.project_id} onChange={(id) => setForm({ ...form, project_id: id })} />
          </Field>
        )}
        <Field label="Checklist">
          <Select required value={form.safety_checklist_id ?? ''} onChange={(e) => setForm({ ...form, safety_checklist_id: Number(e.target.value) || undefined })}>
            <option value="">Select checklist…</option>
            {checklists?.data.filter((c) => c.is_active !== false).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Type">
            <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as AuditType })}>
              {AUDIT_TYPES.map((t) => <option key={t} value={t}>{humanize(t)}</option>)}
            </Select>
          </Field>
          <Field label="Date">
            <Input type="date" required value={form.audit_date} onChange={(e) => setForm({ ...form, audit_date: e.target.value })} />
          </Field>
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={isLoading}>Schedule</Button>
        </div>
      </form>
    </Modal>
  );
}

function CompleteAuditModal({ audit, onClose }: { audit: SafetyAudit | null; onClose: () => void }) {
  const { data: checklists } = useGetChecklistsQuery(undefined, { skip: !audit });
  const [complete, { isLoading }] = useCompleteAuditMutation();
  const template = checklists?.data.find((c) => c.id === audit?.safety_checklist_id);
  const [rows, setRows] = useState<AuditResultRow[] | null>(null);
  const [remarks, setRemarks] = useState('');

  if (!audit) return null;

  const current: AuditResultRow[] = rows ?? audit.results ?? (template?.items ?? []).map((item) => ({ item, result: 'pass' as AuditItemResult }));
  const update = (idx: number, patch: Partial<AuditResultRow>) => setRows(current.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  const readOnly = audit.status === 'completed';

  const submit = async () => {
    try {
      const { data } = await complete({ id: audit.id, results: current, remarks: remarks || undefined }).unwrap();
      const failed = current.filter((r) => r.result === 'fail').length;
      toast.success(`Audit scored ${data.score}%${failed ? ` — ${failed} incident(s) raised` : ''}`);
      onClose();
    } catch (err) {
      toast.error(rtkErrorMessage(err));
    }
  };

  return (
    <Modal open onClose={onClose} title={`${humanize(audit.type)} · ${audit.audit_date}`} width="max-w-2xl">
      {current.length === 0 ? (
        <EmptyState title="This audit has no checklist items" hint="Pick a checklist template when scheduling." />
      ) : (
        <div className="space-y-3">
          {readOnly && <p className="text-sm">Score: <strong>{audit.score}%</strong></p>}
          <ul className="divide-y divide-[--line] border border-[--line] rounded-lg">
            {current.map((r, idx) => (
              <li key={idx} className="p-3 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm">{r.item}</span>
                  <div className="flex gap-1">
                    {(['pass', 'fail', 'na'] as AuditItemResult[]).map((v) => (
                      <button
                        key={v}
                        type="button"
                        disabled={readOnly}
                        onClick={() => update(idx, { result: v })}
                        className={`px-2.5 py-1 rounded-md text-xs font-mono uppercase border ${
                          r.result === v
                            ? v === 'pass' ? 'bg-[--green-bg] text-[--green] border-transparent'
                              : v === 'fail' ? 'bg-[--rust-bg] text-[--rust] border-transparent'
                              : 'bg-[--paper] text-[--steel] border-transparent'
                            : 'border-[--line] text-[--steel]'
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
                {r.result === 'fail' && (
                  <Input
                    disabled={readOnly}
                    placeholder="What was wrong?"
                    value={r.remarks ?? ''}
                    onChange={(e) => update(idx, { remarks: e.target.value })}
                  />
                )}
              </li>
            ))}
          </ul>
          {!readOnly && (
            <>
              <Field label="Remarks">
                <Textarea rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
              </Field>
              <p className="text-xs text-[--steel]">Each failed item raises an unsafe-condition incident for investigation.</p>
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={onClose}>Cancel</Button>
                <Button disabled={isLoading} onClick={submit}>Submit audit</Button>
              </div>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}

export function AuditsPanel({ projectId }: { projectId?: number }) {
  const { canManageSiteSafety } = useSafetyPermissions();
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [selected, setSelected] = useState<SafetyAudit | null>(null);
  const { data, isLoading, isError } = useGetAuditsQuery(projectId ? { project_id: projectId } : undefined);

  return (
    <div className="space-y-4">
      {canManageSiteSafety && (
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setTemplatesOpen(true)}>Checklist templates</Button>
          <Button onClick={() => setScheduleOpen(true)}>+ Schedule audit</Button>
        </div>
      )}
      {isLoading ? (
        <LoadingState label="Loading audits…" />
      ) : isError ? (
        <ErrorState message="Could not load audits." />
      ) : !data?.data.length ? (
        <EmptyState title="No safety audits yet" hint="Create a checklist template, then schedule a daily or weekly audit." />
      ) : (
        <Table>
          <Thead>
            <tr><Th>Date</Th><Th>Project</Th><Th>Checklist</Th><Th>Type</Th><Th>Score</Th><Th>Status</Th></tr>
          </Thead>
          <Tbody>
            {data.data.map((a) => (
              <Tr key={a.id} onClick={() => setSelected(a)}>
                <Td>{a.audit_date}</Td>
                <Td>{a.project?.name ?? a.project_id}</Td>
                <Td>{a.checklist?.name ?? '—'}</Td>
                <Td className="capitalize">{humanize(a.type)}</Td>
                <Td>
                  {a.score === null ? '—' : (
                    <Badge tone={a.score >= 90 ? 'green' : a.score >= 70 ? 'amber' : 'rust'}>{a.score}%</Badge>
                  )}
                </Td>
                <Td><StatusBadge status={a.status} /></Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      )}
      <ChecklistModal open={templatesOpen} onClose={() => setTemplatesOpen(false)} />
      <ScheduleAuditModal open={scheduleOpen} onClose={() => setScheduleOpen(false)} projectId={projectId} />
      <CompleteAuditModal key={selected?.id} audit={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
