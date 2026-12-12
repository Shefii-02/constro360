import { useState, type FormEvent } from 'react';
import { useCreateTaskMutation, useGetProjectQuery } from '../api/projectApi';
import { TaskBoard } from './TaskBoard';
import { Button, Card, Input, Select } from '../../shared/components/ui';
import { runWithToast } from '../../finance/components/shared';
import { useProjectPermissions } from '../hooks/useProjectPermissions';

export function TasksTab({ projectId }: { projectId: number }) {
  const { canCreateTask } = useProjectPermissions();
  const { data: project } = useGetProjectQuery(projectId);
  const [create] = useCreateTaskMutation();
  const [form, setForm] = useState({ title: '', assigned_to: 0, due_date: '' });

  async function add(e: FormEvent) {
    e.preventDefault();
    await runWithToast(
      () => create({ project_id: projectId, title: form.title.trim(), assigned_to: form.assigned_to || undefined, due_date: form.due_date || undefined }).unwrap(),
      'Task added',
      () => setForm({ title: '', assigned_to: 0, due_date: '' }),
    );
  }

  return (
    <div className="space-y-4">
      {canCreateTask && (
        <Card>
          <form onSubmit={add} className="p-4 grid gap-3 md:grid-cols-[1fr_200px_160px_auto] items-end">
            <Input aria-label="Task title" placeholder="Task title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <Select aria-label="Assign to" value={form.assigned_to || ''} onChange={(e) => setForm({ ...form, assigned_to: Number(e.target.value) })}>
              <option value="">Unassigned</option>
              {(project?.team ?? []).map((m) => <option key={m.user_id} value={m.user_id}>{m.name}</option>)}
            </Select>
            <Input aria-label="Due date" type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
            <Button type="submit" variant="secondary" disabled={!form.title.trim()}>Add task</Button>
          </form>
        </Card>
      )}
      <TaskBoard projectId={projectId} />
    </div>
  );
}
