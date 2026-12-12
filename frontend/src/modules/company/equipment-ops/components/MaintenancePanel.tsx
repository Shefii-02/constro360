import { useState, type FormEvent } from 'react';
import { toast } from 'react-toastify';
import {
  useCompleteJobMutation, useCreateScheduleMutation, useGetDueQuery, useGetFleetQuery, useGetJobsQuery,
  useGetSchedulesQuery, useRaiseJobMutation, useStartJobMutation,
} from '../api/equipmentOpsApi';
import type { MaintenanceJob, MaintenanceSchedule } from '../types/equipmentOps.types';
import { Badge, Button, Card, CardHeader, EmptyState, Field, Input, LoadingState, Select, StatusBadge, Table, Tbody, Td, Textarea, Th, Thead, Tr } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { formatMoney, formatQty } from '../../shared/utils/format';
import { rtkErrorMessage } from '../../shared/utils/rtkError';
import { useEquipmentOpsPermissions } from '../hooks/useEquipmentOpsPermissions';

const TYPE_TONE = { breakdown: 'rust', corrective: 'amber', preventive: 'navy' } as const;

async function run(fn: () => Promise<unknown>, msg: string, done?: () => void) {
  try {
    await fn();
    toast.success(msg);
    done?.();
  } catch (err) {
    toast.error(rtkErrorMessage(err));
  }
}

const dueLabel = (s: MaintenanceSchedule) =>
  s.interval_type === 'days'
    ? (s.remaining! < 0 ? `${-s.remaining!} days overdue` : `due in ${s.remaining} days`)
    : (s.remaining! < 0 ? `${formatQty(-s.remaining!)} ${s.equipment.meter_unit === 'hours' ? 'h' : 'km'} overdue` : `due in ${formatQty(s.remaining!)} ${s.equipment.meter_unit === 'hours' ? 'h' : 'km'}`);

function CompleteJobModal({ job, onClose }: { job: MaintenanceJob; onClose: () => void }) {
  const [complete, { isLoading }] = useCompleteJobMutation();
  const [form, setForm] = useState({ work_done: '', labour_cost: 0, parts_cost: 0, vendor: job.vendor ?? '' });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(() => complete({ id: job.id, ...form, vendor: form.vendor || undefined }).unwrap(), `${job.job_no} completed`, onClose);
  };

  return (
    <Modal open onClose={onClose} title={`Complete ${job.job_no} · ${job.equipment.code}`} width="max-w-lg">
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm bg-[--paper] rounded-lg p-3">{job.description}</p>
        <Field label="Work done"><Textarea rows={3} required value={form.work_done} onChange={(e) => setForm({ ...form, work_done: e.target.value })} /></Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Labour cost"><Input type="number" min={0} step="0.01" value={form.labour_cost || ''} onChange={(e) => setForm({ ...form, labour_cost: Number(e.target.value) })} /></Field>
          <Field label="Parts cost"><Input type="number" min={0} step="0.01" value={form.parts_cost || ''} onChange={(e) => setForm({ ...form, parts_cost: Number(e.target.value) })} /></Field>
          <Field label="Vendor"><Input value={form.vendor} onChange={(e) => setForm({ ...form, vendor: e.target.value })} /></Field>
        </div>
        {job.schedule && <p className="text-xs text-[--steel]">Completing this rolls “{job.schedule.task}” forward to its next due point.</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={isLoading}>Complete job</Button>
        </div>
      </form>
    </Modal>
  );
}

function NewScheduleModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: fleet } = useGetFleetQuery(undefined, { skip: !open });
  const [create, { isLoading }] = useCreateScheduleMutation();
  const [form, setForm] = useState({ id: 0, task: '', interval_type: 'meter' as 'days' | 'meter', interval_value: 250, last_done_date: '', last_done_meter: '' });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(() => create({
      id: form.id,
      task: form.task,
      interval_type: form.interval_type,
      interval_value: form.interval_value,
      last_done_date: form.last_done_date || undefined,
      last_done_meter: form.last_done_meter ? Number(form.last_done_meter) : undefined,
    }).unwrap(), 'Preventive schedule added', onClose);
  };

  return (
    <Modal open={open} onClose={onClose} title="New preventive maintenance schedule" width="max-w-lg">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Machine">
          <Select required value={form.id || ''} onChange={(e) => setForm({ ...form, id: Number(e.target.value) })}>
            <option value="">Select machine…</option>
            {fleet?.data.map((m) => <option key={m.id} value={m.id}>{m.code} — {m.name}</option>)}
          </Select>
        </Field>
        <Field label="Task"><Input required placeholder="Engine oil & filter change" value={form.task} onChange={(e) => setForm({ ...form, task: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Every">
            <Select value={form.interval_type} onChange={(e) => setForm({ ...form, interval_type: e.target.value as 'days' | 'meter' })}>
              <option value="meter">Hours / km of use</option>
              <option value="days">Calendar days</option>
            </Select>
          </Field>
          <Field label="Interval"><Input type="number" min={1} required value={form.interval_value} onChange={(e) => setForm({ ...form, interval_value: Number(e.target.value) })} /></Field>
          {form.interval_type === 'days' ? (
            <Field label="Last done on"><Input type="date" value={form.last_done_date} onChange={(e) => setForm({ ...form, last_done_date: e.target.value })} /></Field>
          ) : (
            <Field label="Last done at reading"><Input type="number" min={0} step="0.1" value={form.last_done_meter} onChange={(e) => setForm({ ...form, last_done_meter: e.target.value })} /></Field>
          )}
        </div>
        <p className="text-xs text-[--steel]">Leave “last done” empty to count from today / the current meter reading.</p>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={isLoading}>Add schedule</Button>
        </div>
      </form>
    </Modal>
  );
}

export function MaintenancePanel() {
  const { canMaintain } = useEquipmentOpsPermissions();
  const [jobStatus, setJobStatus] = useState('active');
  const due = useGetDueQuery();
  const jobs = useGetJobsQuery({ status: jobStatus });
  const schedules = useGetSchedulesQuery();
  const [raise] = useRaiseJobMutation();
  const [start] = useStartJobMutation();
  const [completing, setCompleting] = useState<MaintenanceJob | null>(null);
  const [newSchedule, setNewSchedule] = useState(false);

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader title="Service due" meta="Within 7 days or 50 hours/km" action={canMaintain && <Button variant="secondary" onClick={() => setNewSchedule(true)}>+ Schedule</Button>} />
        {due.isLoading ? <LoadingState /> : !due.data?.data.length ? (
          <p className="text-sm text-[--steel]">Nothing due. Add preventive schedules so services aren't missed.</p>
        ) : (
          <ul className="divide-y divide-[--line] text-sm">
            {due.data.data.map((s) => (
              <li key={s.id} className="py-2 flex items-center justify-between gap-3">
                <span><span className="font-mono text-xs text-[--steel] mr-2">{s.equipment.code}</span>{s.task}</span>
                <span className="flex items-center gap-2">
                  <Badge tone={s.overdue ? 'rust' : 'amber'}>{dueLabel(s)}</Badge>
                  {s.has_open_job ? <Badge>job open</Badge> : canMaintain && (
                    <Button variant="ghost" onClick={() => run(
                      () => raise({ id: s.equipment_id, type: 'preventive', description: s.task, maintenance_schedule_id: s.id }).unwrap(),
                      'Service job raised',
                    )}>Raise job</Button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card padded={false}>
        <div className="p-5 pb-0">
          <CardHeader
            title="Maintenance jobs"
            action={(
              <Select value={jobStatus} onChange={(e) => setJobStatus(e.target.value)}>
                <option value="active">Open & in progress</option>
                <option value="completed">Completed</option>
                <option value="">All</option>
              </Select>
            )}
          />
        </div>
        {jobs.isLoading ? <LoadingState /> : !jobs.data?.data.length ? <div className="p-5"><EmptyState title="No jobs" /></div> : (
          <Table>
            <Thead><tr><Th>Job</Th><Th>Machine</Th><Th>Type</Th><Th>Description</Th><Th>Reported</Th><Th>Downtime</Th><Th>Cost</Th><Th>Status</Th><Th /></tr></Thead>
            <Tbody>
              {jobs.data.data.map((j) => (
                <Tr key={j.id}>
                  <Td className="font-mono">{j.job_no}</Td>
                  <Td>{j.equipment.code}</Td>
                  <Td><Badge tone={TYPE_TONE[j.type]}>{j.type}</Badge></Td>
                  <Td className="text-xs max-w-xs">{j.description}{j.work_done && <span className="block text-[--steel]">Done: {j.work_done}</span>}</Td>
                  <Td className="whitespace-nowrap">{new Date(j.reported_at).toLocaleString()}</Td>
                  <Td>{formatQty(j.downtime_hours)} h</Td>
                  <Td>{j.total_cost ? formatMoney(j.total_cost) : '—'}</Td>
                  <Td><StatusBadge status={j.status} /></Td>
                  <Td className="text-right whitespace-nowrap">
                    {canMaintain && j.status === 'open' && <Button variant="ghost" onClick={() => run(() => start(j.id).unwrap(), 'Job started')}>Start</Button>}
                    {canMaintain && j.status !== 'completed' && <Button variant="ghost" onClick={() => setCompleting(j)}>Complete</Button>}
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        )}
      </Card>

      <Card padded={false}>
        <div className="p-5 pb-0"><CardHeader title="Preventive schedules" /></div>
        {!schedules.data?.data.length ? <div className="p-5"><EmptyState title="No schedules" /></div> : (
          <Table>
            <Thead><tr><Th>Machine</Th><Th>Task</Th><Th>Every</Th><Th>Last done</Th><Th>Next due</Th></tr></Thead>
            <Tbody>
              {schedules.data.data.map((s) => (
                <Tr key={s.id}>
                  <Td>{s.equipment.code}</Td>
                  <Td>{s.task}</Td>
                  <Td>{s.interval_value} {s.interval_type === 'days' ? 'days' : s.equipment.meter_unit === 'hours' ? 'hours' : 'km'}</Td>
                  <Td>{s.interval_type === 'days' ? s.last_done_date ?? '—' : s.last_done_meter === null ? '—' : formatQty(s.last_done_meter)}</Td>
                  <Td>{s.interval_type === 'days' ? s.next_due_date : `${formatQty(s.next_due_meter)} (now ${formatQty(s.equipment.current_meter)})`}</Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        )}
      </Card>

      {completing && <CompleteJobModal key={completing.id} job={completing} onClose={() => setCompleting(null)} />}
      <NewScheduleModal open={newSchedule} onClose={() => setNewSchedule(false)} />
    </div>
  );
}

