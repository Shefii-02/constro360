import { useState, type FormEvent } from 'react';
import { useAssignTeamMemberMutation, useGetProjectQuery, useRemoveTeamMemberMutation } from '../api/projectApi';
import { useGetStaffQuery } from '../../crm/api/leadApi';
import { Button, Card, ErrorState, Input, LoadingState, Select } from '../../shared/components/ui';
import { runWithToast } from '../../finance/components/shared';
import { useProjectPermissions } from '../hooks/useProjectPermissions';

export function TeamTab({ projectId }: { projectId: number }) {
  const { canEditProject } = useProjectPermissions();
  const { data: project, isLoading, isError } = useGetProjectQuery(projectId);
  const { data: staff } = useGetStaffQuery(undefined, { skip: !canEditProject });
  const [assign] = useAssignTeamMemberMutation();
  const [remove] = useRemoveTeamMemberMutation();
  const [form, setForm] = useState({ user_id: 0, role_in_project: '' });

  if (isLoading) return <LoadingState label="Loading team…" />;
  if (isError || !project) return <ErrorState message="Could not load the team." />;

  const team = project.team ?? [];
  const available = (staff ?? []).filter((s) => !team.some((m) => m.user_id === s.id));

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!form.user_id) return;
    await runWithToast(
      () => assign({ projectId, user_id: form.user_id, role_in_project: form.role_in_project || undefined }).unwrap(),
      'Team member added',
      () => setForm({ user_id: 0, role_in_project: '' }),
    );
  }

  return (
    <div className="space-y-4">
      {canEditProject && (
        <Card>
          <form onSubmit={add} className="p-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] items-end">
            <Select aria-label="Person" value={form.user_id || ''} onChange={(e) => setForm({ ...form, user_id: Number(e.target.value) })}>
              <option value="">Select a person…</option>
              {available.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
            <Input aria-label="Role on this project" placeholder="Role (e.g. Site engineer)" value={form.role_in_project} onChange={(e) => setForm({ ...form, role_in_project: e.target.value })} />
            <Button type="submit" variant="secondary" disabled={!form.user_id}>Add to team</Button>
          </form>
        </Card>
      )}

      <div className="bg-white border border-[--line] rounded-xl divide-y divide-[--line]">
        {project.project_manager && (
          <div className="flex items-center gap-3 px-4 py-3 text-sm">
            <div className="flex-1"><div className="font-medium text-[--ink]">{project.project_manager.name}</div><div className="text-xs text-[--steel]">Project manager</div></div>
          </div>
        )}
        {team.map((m) => (
          <div key={m.user_id} className="flex items-center gap-3 px-4 py-3 text-sm">
            <div className="flex-1"><div className="font-medium text-[--ink]">{m.name}</div><div className="text-xs text-[--steel]">{m.role_in_project ?? 'Team member'}</div></div>
            {canEditProject && (
              <Button variant="danger" onClick={() => { if (confirm(`Remove ${m.name} from this project?`)) runWithToast(() => remove({ projectId, userId: m.user_id }).unwrap(), 'Removed from team'); }}>Remove</Button>
            )}
          </div>
        ))}
        {!team.length && !project.project_manager && <div className="p-6 text-sm text-[--steel]">No one is on this project yet.</div>}
      </div>
    </div>
  );
}
