import { useState, type FormEvent } from 'react';
import { toast } from 'react-toastify';
import {
  useCloseIncidentMutation,
  useGetIncidentsQuery,
  useInvestigateIncidentMutation,
  useRecordIncidentFindingsMutation,
  useReportIncidentMutation,
} from '../api/safetyApi';
import { useGetStaffQuery } from '../../crm/api/leadApi';
import type { IncidentType, ReportIncidentPayload, SafetyIncident, Severity } from '../types/safety.types';
import {
  Badge, Button, EmptyState, ErrorState, Field, Input, LoadingState, Select, StatusBadge,
  Table, Tbody, Td, Textarea, Th, Thead, Tr,
} from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { rtkErrorMessage } from '../../shared/utils/rtkError';
import { useSafetyPermissions } from '../hooks/useSafetyPermissions';
import { ProjectSelect } from '../../shared/components/ProjectSelect';
import { humanize, severityTone } from './labels';

const TYPES: IncidentType[] = ['accident', 'near_miss', 'unsafe_act', 'unsafe_condition', 'property_damage', 'environmental'];
const SEVERITIES: Severity[] = ['low', 'medium', 'high', 'critical'];

function ReportIncidentModal({ open, onClose, projectId }: { open: boolean; onClose: () => void; projectId?: number }) {
  const [report, { isLoading }] = useReportIncidentMutation();
  const [form, setForm] = useState<Partial<ReportIncidentPayload>>({ type: 'near_miss', severity: 'low' });
  const set = <K extends keyof ReportIncidentPayload>(k: K, v: ReportIncidentPayload[K]) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await report({ ...form, project_id: form.project_id ?? projectId } as ReportIncidentPayload).unwrap();
      toast.success(`Incident ${data.incident_no} reported`);
      setForm({ type: 'near_miss', severity: 'low' });
      onClose();
    } catch (err) {
      toast.error(rtkErrorMessage(err));
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Report incident" width="max-w-lg">
      <form onSubmit={submit} className="space-y-4">
        {!projectId && (
          <Field label="Project">
            <ProjectSelect required value={form.project_id} onChange={(id) => set('project_id', id as number)} />
          </Field>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Type">
            <Select value={form.type} onChange={(e) => set('type', e.target.value as IncidentType)}>
              {TYPES.map((t) => <option key={t} value={t}>{humanize(t)}</option>)}
            </Select>
          </Field>
          <Field label="Severity">
            <Select value={form.severity} onChange={(e) => set('severity', e.target.value as Severity)}>
              {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
          </Field>
          <Field label="Occurred at">
            <Input type="datetime-local" required value={form.occurred_at ?? ''} onChange={(e) => set('occurred_at', e.target.value)} />
          </Field>
          <Field label="Location">
            <Input value={form.location ?? ''} onChange={(e) => set('location', e.target.value)} placeholder="Block A, 3rd floor" />
          </Field>
          <Field label="Injured persons">
            <Input type="number" min={0} value={form.injured_count ?? 0} onChange={(e) => set('injured_count', Number(e.target.value))} />
          </Field>
          <label className="flex items-center gap-2 text-sm mt-6">
            <input type="checkbox" checked={!!form.lost_time} onChange={(e) => set('lost_time', e.target.checked)} />
            Lost-time injury
          </label>
        </div>
        <Field label="What happened">
          <Textarea required rows={4} value={form.description ?? ''} onChange={(e) => set('description', e.target.value)} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={isLoading}>{isLoading ? 'Saving…' : 'Report'}</Button>
        </div>
      </form>
    </Modal>
  );
}

function IncidentDetailModal({ incident, onClose }: { incident: SafetyIncident | null; onClose: () => void }) {
  const { canInvestigate } = useSafetyPermissions();
  const { data: staff } = useGetStaffQuery(undefined, { skip: !incident });
  const [investigate, invState] = useInvestigateIncidentMutation();
  const [recordFindings, findState] = useRecordIncidentFindingsMutation();
  const [closeIncident, closeState] = useCloseIncidentMutation();
  const [investigatorId, setInvestigatorId] = useState<number>();
  const [findings, setFindings] = useState({ root_cause: '', corrective_action: '', action_due_date: '' });

  if (!incident) return null;

  const run = async (fn: () => Promise<unknown>, msg: string) => {
    try {
      await fn();
      toast.success(msg);
      onClose();
    } catch (err) {
      toast.error(rtkErrorMessage(err));
    }
  };

  return (
    <Modal open onClose={onClose} title={`${incident.incident_no} · ${humanize(incident.type)}`} width="max-w-2xl">
      <div className="space-y-4 text-sm">
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={incident.status} />
          <Badge tone={severityTone(incident.severity)}>{incident.severity}</Badge>
          {incident.lost_time && <Badge tone="rust">lost time</Badge>}
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-2">
          <dt className="text-[--steel]">Project</dt><dd>{incident.project?.name ?? incident.project_id}</dd>
          <dt className="text-[--steel]">Occurred</dt><dd>{new Date(incident.occurred_at).toLocaleString()}</dd>
          <dt className="text-[--steel]">Location</dt><dd>{incident.location ?? '—'}</dd>
          <dt className="text-[--steel]">Injured</dt><dd>{incident.injured_count}</dd>
          <dt className="text-[--steel]">Reported by</dt><dd>{incident.reporter?.name ?? '—'}</dd>
          <dt className="text-[--steel]">Investigator</dt><dd>{incident.investigator?.name ?? '—'}</dd>
        </dl>
        <p className="whitespace-pre-wrap bg-[--paper] rounded-lg p-3">{incident.description}</p>
        {incident.root_cause && (
          <div className="space-y-1">
            <p><span className="text-[--steel]">Root cause:</span> {incident.root_cause}</p>
            <p><span className="text-[--steel]">Corrective action:</span> {incident.corrective_action}</p>
            {incident.action_due_date && <p><span className="text-[--steel]">Due:</span> {incident.action_due_date}</p>}
          </div>
        )}

        {canInvestigate && incident.status === 'reported' && (
          <div className="flex items-end gap-2 border-t border-[--line] pt-4">
            <Field label="Assign investigator">
              <Select value={investigatorId ?? ''} onChange={(e) => setInvestigatorId(Number(e.target.value) || undefined)}>
                <option value="">Select…</option>
                {staff?.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </Select>
            </Field>
            <Button
              disabled={!investigatorId || invState.isLoading}
              onClick={() => run(() => investigate({ id: incident.id, investigator_id: investigatorId! }).unwrap(), 'Investigation started')}
            >
              Start investigation
            </Button>
          </div>
        )}

        {canInvestigate && (incident.status === 'investigating' || incident.status === 'action_pending') && (
          <div className="space-y-3 border-t border-[--line] pt-4">
            <Field label="Root cause">
              <Textarea rows={2} value={findings.root_cause || incident.root_cause || ''} onChange={(e) => setFindings({ ...findings, root_cause: e.target.value })} />
            </Field>
            <Field label="Corrective action">
              <Textarea rows={2} value={findings.corrective_action || incident.corrective_action || ''} onChange={(e) => setFindings({ ...findings, corrective_action: e.target.value })} />
            </Field>
            <Field label="Action due date">
              <Input type="date" value={findings.action_due_date} onChange={(e) => setFindings({ ...findings, action_due_date: e.target.value })} />
            </Field>
            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                disabled={findState.isLoading}
                onClick={() =>
                  run(
                    () =>
                      recordFindings({
                        id: incident.id,
                        root_cause: findings.root_cause || incident.root_cause || '',
                        corrective_action: findings.corrective_action || incident.corrective_action || '',
                        action_due_date: findings.action_due_date || undefined,
                      }).unwrap(),
                    'Findings saved',
                  )
                }
              >
                Save findings
              </Button>
              {incident.status === 'action_pending' && (
                <Button disabled={closeState.isLoading} onClick={() => run(() => closeIncident(incident.id).unwrap(), 'Incident closed')}>
                  Close incident
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

export function IncidentsPanel({ projectId }: { projectId?: number }) {
  const { canReportIncident } = useSafetyPermissions();
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [selected, setSelected] = useState<SafetyIncident | null>(null);
  const { data, isLoading, isError } = useGetIncidentsQuery({
    ...(projectId ? { project_id: projectId } : {}),
    ...(status ? { status } : {}),
    ...(type ? { type } : {}),
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 justify-between">
        <div className="flex gap-2">
          <Select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {['reported', 'investigating', 'action_pending', 'closed'].map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
          </Select>
          <Select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">All types</option>
            {TYPES.map((t) => <option key={t} value={t}>{humanize(t)}</option>)}
          </Select>
        </div>
        {canReportIncident && <Button onClick={() => setReportOpen(true)}>+ Report incident</Button>}
      </div>

      {isLoading ? (
        <LoadingState label="Loading incidents…" />
      ) : isError ? (
        <ErrorState message="Could not load incidents." />
      ) : !data?.data.length ? (
        <EmptyState title="No incidents recorded" hint="Report accidents and near misses as soon as they happen." />
      ) : (
        <Table>
          <Thead>
            <tr><Th>No.</Th><Th>Occurred</Th><Th>Project</Th><Th>Type</Th><Th>Severity</Th><Th>Status</Th></tr>
          </Thead>
          <Tbody>
            {data.data.map((i) => (
              <Tr key={i.id} onClick={() => setSelected(i)}>
                <Td className="font-mono">{i.incident_no}</Td>
                <Td>{new Date(i.occurred_at).toLocaleDateString()}</Td>
                <Td>{i.project?.name ?? i.project_id}</Td>
                <Td className="capitalize">{humanize(i.type)}</Td>
                <Td><Badge tone={severityTone(i.severity)}>{i.severity}</Badge></Td>
                <Td><StatusBadge status={i.status} /></Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      )}

      <ReportIncidentModal open={reportOpen} onClose={() => setReportOpen(false)} projectId={projectId} />
      <IncidentDetailModal key={selected?.id} incident={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
