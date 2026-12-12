import { useState, type FormEvent } from 'react';
import { useCreateProjectMutation, useUpdateProjectMutation } from '../api/projectApi';
import { useGetClientsQuery } from '../../clients/api/clientApi';
import type { CreateProjectPayload, Project, ProjectStatus } from '../types/project.types';

// The values the server accepts (see Project::STATUS_FLOW).
const STATUSES: { value: ProjectStatus; label: string }[] = [
  { value: 'planning', label: 'Planning' },
  { value: 'active', label: 'Active' },
  { value: 'on_hold', label: 'On hold' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const input =
  'mt-1.5 w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow';
const label = 'block text-xs font-semibold text-[--steel] uppercase tracking-wide mb-1';

/** Create a project, or edit one when `project` is given (client and status are fixed on edit). */
export function ProjectForm({ project, onCreated, onSaved }: { project?: Project; onCreated?: () => void; onSaved?: () => void }) {
  const [createProject, { isLoading: creating, error: createError }] = useCreateProjectMutation();
  const [updateProject, { isLoading: updating, error: updateError }] = useUpdateProjectMutation();
  const { data: clients } = useGetClientsQuery({ per_page: 200 });
  const [form, setForm] = useState<CreateProjectPayload>({
    client_id: project?.client?.id ?? 0,
    name: project?.name ?? '',
    site_address: project?.site_address ?? undefined,
    start_date: project?.start_date ?? undefined,
    end_date: project?.end_date ?? undefined,
    status: project?.status ?? 'planning',
    contract_value: project?.contract_value ?? undefined,
    budget: project?.budget_amount ?? undefined,
  });

  const update = <K extends keyof CreateProjectPayload>(key: K, value: CreateProjectPayload[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (project) {
      const { client_id: _c, proposal_id: _p, status: _s, ...rest } = form;
      await updateProject({ id: project.id, payload: rest }).unwrap();
      onSaved?.();
    } else {
      await createProject(form).unwrap();
      onCreated?.();
    }
  }

  const saving = creating || updating;
  const error = createError || updateError;
  const errData = (error as { data?: { message?: string; errors?: Record<string, string[]> } } | undefined)?.data;

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-md bg-white border border-[--line] rounded-xl p-5 blueprint-card">
      <div>
        <label htmlFor="project-client" className={label}>Client *</label>
        <select
          id="project-client"
          required
          disabled={!!project}
          value={form.client_id || ''}
          onChange={(e) => update('client_id', Number(e.target.value))}
          className={input}
        >
          <option value="">Select a client…</option>
          {clients?.data.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="project-name" className={label}>Project Name *</label>
        <input id="project-name" required maxLength={200} value={form.name} onChange={(e) => update('name', e.target.value)} className={input} />
      </div>
      <div>
        <label htmlFor="project-address" className={label}>Site Address</label>
        <textarea id="project-address" rows={2} value={form.site_address ?? ''} onChange={(e) => update('site_address', e.target.value)} className={input} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label htmlFor="project-start" className={label}>Start Date</label>
          <input id="project-start" type="date" value={form.start_date ?? ''} onChange={(e) => update('start_date', e.target.value)} className={input} />
        </div>
        <div>
          <label htmlFor="project-end" className={label}>End Date</label>
          <input id="project-end" type="date" value={form.end_date ?? ''} onChange={(e) => update('end_date', e.target.value)} className={input} />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {!project && (
          <div>
            <label htmlFor="project-status" className={label}>Status</label>
            <select id="project-status" value={form.status} onChange={(e) => update('status', e.target.value as ProjectStatus)} className={input}>
              {STATUSES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label htmlFor="project-value" className={label}>Contract Value (₹)</label>
          <input
            id="project-value"
            type="number"
            min={0}
            value={form.contract_value ?? ''}
            onChange={(e) => update('contract_value', e.target.value ? Number(e.target.value) : undefined)}
            className={input}
          />
        </div>
      </div>

      <div>
        <label htmlFor="project-budget" className={label}>Budget (₹)</label>
        <input
          id="project-budget"
          type="number"
          min={0}
          value={form.budget ?? ''}
          onChange={(e) => update('budget', e.target.value ? Number(e.target.value) : undefined)}
          className={input}
        />
      </div>

      {error && (
        <p className="text-sm text-[--rust]">
          {errData?.errors ? Object.values(errData.errors).flat().join(' ') : errData?.message ?? 'Could not save project.'}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="bg-[--navy] hover:bg-[--navy-deep] text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 transition-colors"
      >
        {saving ? 'Saving…' : project ? 'Save Changes' : 'Create Project'}
      </button>
    </form>
  );
}
