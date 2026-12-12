import { useState, type FormEvent } from 'react';
import { useCreateActivityMutation, useCreateWbsItemMutation, useGetScheduleQuery, useUpdateActivityMutation } from '../api/projectApi';
import type { ActivityStatus } from '../types/project.types';
import { GanttChart } from './GanttChart';
import { Button, Card, ErrorState, Input, LoadingState, Select } from '../../shared/components/ui';
import { runWithToast } from '../../finance/components/shared';
import { useProjectPermissions } from '../hooks/useProjectPermissions';

const STATUSES: { value: ActivityStatus; label: string }[] = [
  { value: 'not_started', label: 'Not started' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'delayed', label: 'Delayed' },
];

export function ScheduleTab({ projectId }: { projectId: number }) {
  const { canUseWbs } = useProjectPermissions();
  const { data, isLoading, isError } = useGetScheduleQuery(projectId);
  const [createWbs] = useCreateWbsItemMutation();
  const [createActivity] = useCreateActivityMutation();
  const [updateActivity] = useUpdateActivityMutation();
  const [wbsName, setWbsName] = useState('');
  const [act, setAct] = useState({ wbsItemId: 0, name: '', planned_start: '', planned_end: '' });

  if (isLoading) return <LoadingState label="Loading schedule…" />;
  if (isError || !data) return <ErrorState message="Could not load the schedule." />;

  async function addWbs(e: FormEvent) {
    e.preventDefault();
    if (!wbsName.trim()) return;
    await runWithToast(() => createWbs({ project_id: projectId, name: wbsName.trim() }).unwrap(), 'Work package added', () => setWbsName(''));
  }

  async function addActivity(e: FormEvent) {
    e.preventDefault();
    if (!act.wbsItemId || !act.name.trim()) return;
    await runWithToast(
      () => createActivity({ projectId, wbsItemId: act.wbsItemId, name: act.name.trim(), planned_start: act.planned_start || undefined, planned_end: act.planned_end || undefined }).unwrap(),
      'Activity added',
      () => setAct((a) => ({ ...a, name: '', planned_start: '', planned_end: '' })),
    );
  }

  return (
    <div className="space-y-5">
      <GanttChart items={data.wbs_items} milestones={data.milestones} />

      {canUseWbs && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <form onSubmit={addWbs} className="p-4 space-y-3">
              <h3 className="font-display text-sm font-semibold text-[--ink]">Add work package</h3>
              <Input aria-label="Work package name" placeholder="e.g. Foundation" value={wbsName} onChange={(e) => setWbsName(e.target.value)} />
              <Button type="submit" variant="secondary" disabled={!wbsName.trim()}>Add</Button>
            </form>
          </Card>
          <Card>
            <form onSubmit={addActivity} className="p-4 space-y-3">
              <h3 className="font-display text-sm font-semibold text-[--ink]">Add activity</h3>
              <Select aria-label="Work package" value={act.wbsItemId || ''} onChange={(e) => setAct({ ...act, wbsItemId: Number(e.target.value) })}>
                <option value="">Select work package…</option>
                {data.wbs_items.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </Select>
              <Input aria-label="Activity name" placeholder="Activity name" value={act.name} onChange={(e) => setAct({ ...act, name: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <Input aria-label="Planned start" type="date" value={act.planned_start} onChange={(e) => setAct({ ...act, planned_start: e.target.value })} />
                <Input aria-label="Planned end" type="date" min={act.planned_start || undefined} value={act.planned_end} onChange={(e) => setAct({ ...act, planned_end: e.target.value })} />
              </div>
              <Button type="submit" variant="secondary" disabled={!act.wbsItemId || !act.name.trim()}>Add</Button>
            </form>
          </Card>
        </div>
      )}

      {data.wbs_items.some((w) => w.activities.length) && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse bg-white border border-[--line] rounded-xl min-w-[640px]">
            <thead>
              <tr className="text-left bg-[--paper] text-[13px] text-[--ink]">
                <th className="py-3 px-3">Work package</th><th className="py-3 pr-3">Activity</th><th className="py-3 pr-3">Planned</th><th className="py-3 pr-3">Actual</th><th className="py-3 pr-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.wbs_items.flatMap((w) =>
                w.activities.map((a) => (
                  <tr key={a.id} className="border-t border-[--line] text-[13px] text-[--ink]">
                    <td className="py-2 px-3">{w.name}</td>
                    <td className="py-2 pr-3">{a.name}</td>
                    <td className="py-2 pr-3">{a.planned_start?.slice(0, 10) ?? '—'} → {a.planned_end?.slice(0, 10) ?? '—'}</td>
                    <td className="py-2 pr-3">{a.actual_start?.slice(0, 10) ?? '—'} → {a.actual_end?.slice(0, 10) ?? '—'}</td>
                    <td className="py-2 pr-3">
                      {canUseWbs ? (
                        <Select aria-label={`Status of ${a.name}`} value={a.status} onChange={(e) => runWithToast(() => updateActivity({ projectId, id: a.id, payload: { status: e.target.value as ActivityStatus } }).unwrap(), 'Activity updated')}>
                          {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                        </Select>
                      ) : a.status.replace('_', ' ')}
                    </td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
