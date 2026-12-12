import { useState, type FormEvent } from 'react';
import { useAchieveMilestoneMutation, useCreateMilestoneMutation, useDeleteMilestoneMutation, useGetScheduleQuery } from '../api/projectApi';
import { Badge, Button, Card, ErrorState, Input, LoadingState } from '../../shared/components/ui';
import { runWithToast } from '../../finance/components/shared';
import { useFeatureFlag } from '../../shared/hooks/useFeatureFlag';
import { isoDate } from '../../shared/utils/format';

export function MilestonesTab({ projectId }: { projectId: number }) {
  const canEdit = useFeatureFlag('PROJECT_EXECUTION', 'PROJECT_EXECUTION.PROGRESS_MONITORING', 'PROJECT_EXECUTION.PROGRESS_MONITORING.edit');
  const { data, isLoading, isError } = useGetScheduleQuery(projectId);
  const [create] = useCreateMilestoneMutation();
  const [achieve] = useAchieveMilestoneMutation();
  const [remove] = useDeleteMilestoneMutation();
  const [form, setForm] = useState({ name: '', target_date: '' });

  if (isLoading) return <LoadingState label="Loading milestones…" />;
  if (isError || !data) return <ErrorState message="Could not load milestones." />;

  const today = isoDate();

  async function add(e: FormEvent) {
    e.preventDefault();
    await runWithToast(() => create({ projectId, ...form }).unwrap(), 'Milestone added', () => setForm({ name: '', target_date: '' }));
  }

  return (
    <div className="space-y-4">
      {canEdit && (
        <Card>
          <form onSubmit={add} className="p-4 grid gap-3 sm:grid-cols-[1fr_180px_auto] items-end">
            <Input aria-label="Milestone name" placeholder="Milestone name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input aria-label="Target date" type="date" required value={form.target_date} onChange={(e) => setForm({ ...form, target_date: e.target.value })} />
            <Button type="submit" variant="secondary">Add milestone</Button>
          </form>
        </Card>
      )}

      {!data.milestones.length ? (
        <div className="p-6 text-sm text-[--steel] bg-white border border-[--line] rounded-xl">No milestones yet.</div>
      ) : (
        <div className="bg-white border border-[--line] rounded-xl divide-y divide-[--line]">
          {data.milestones.map((m) => {
            const done = !!m.actual_date || m.status === 'achieved';
            const overdue = !done && m.target_date.slice(0, 10) < today;
            return (
              <div key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                <div className="flex-1 min-w-[180px]">
                  <div className="font-medium text-[--ink]">{m.name}</div>
                  <div className="text-xs text-[--steel]">Target {m.target_date.slice(0, 10)}{m.actual_date ? ` · achieved ${m.actual_date.slice(0, 10)}` : ''}</div>
                </div>
                <Badge tone={done ? 'green' : overdue ? 'rust' : 'amber'}>{done ? 'Achieved' : overdue ? 'Overdue' : 'Upcoming'}</Badge>
                {canEdit && (
                  <div className="flex gap-2">
                    {!done && <Button variant="secondary" onClick={() => runWithToast(() => achieve({ projectId, id: m.id }).unwrap(), 'Milestone achieved')}>Mark achieved</Button>}
                    <Button variant="danger" onClick={() => { if (confirm(`Delete milestone “${m.name}”?`)) runWithToast(() => remove({ projectId, id: m.id }).unwrap(), 'Milestone deleted'); }}>Delete</Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
