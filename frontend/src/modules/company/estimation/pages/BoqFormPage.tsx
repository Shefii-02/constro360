import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useCreateBoqMutation, useGetBoqQuery, useUpdateBoqMutation } from '../api/estimationApi';
import { useGetProjectsQuery } from '../../project-execution/api/projectApi';
import { useGetLeadsQuery } from '../../crm/api/leadApi';
import { Button, Card, Select, ErrorState, Field, Input, LoadingState, PageHeader, Textarea } from '../../shared/components/ui';

/** Create a BOQ (then add lines on its page) or edit its title and description. */
export function BoqFormPage() {
  const { boqId } = useParams<{ boqId: string }>();
  const id = boqId ? Number(boqId) : undefined;
  const navigate = useNavigate();
  const { data: boq, isLoading, isError } = useGetBoqQuery(id ?? 0, { skip: !id });
  const [create, createState] = useCreateBoqMutation();
  const [update, updateState] = useUpdateBoqMutation();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState('');
  const [leadId, setLeadId] = useState('');
  const projects = useGetProjectsQuery();
  const leads = useGetLeadsQuery({ per_page: 100 } as never);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (boq) {
      setTitle(boq.title ?? '');
      setDescription(boq.description ?? '');
      setProjectId(boq.project_id ? String(boq.project_id) : '');
      setLeadId(boq.lead_id ? String(boq.lead_id) : '');
    }
  }, [boq]);

  if (id && isLoading) return <div className="p-6 lg:p-8"><LoadingState label="Loading BOQ…" /></div>;
  if (id && (isError || !boq)) return <div className="p-6 lg:p-8"><ErrorState message="Couldn't load this BOQ." /></div>;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      if (id) {
        await update({ id, data: { title, description, project_id: projectId ? Number(projectId) : null, lead_id: leadId ? Number(leadId) : null } as never }).unwrap();
        navigate(`/boqs/${id}`);
      } else {
        const created = await create({ title, description, project_id: projectId ? Number(projectId) : undefined, lead_id: leadId ? Number(leadId) : undefined } as never).unwrap();
        navigate(`/boqs/${created.id}`);
      }
    } catch (err) {
      const d = (err as { data?: { message?: string; errors?: Record<string, string[]> } })?.data;
      setError(d?.errors ? Object.values(d.errors).flat()[0] : d?.message ?? 'Could not save the BOQ.');
    }
  }

  return (
    <div className="p-6 lg:p-8 space-y-5 max-w-2xl">
      <PageHeader title={id ? 'Edit BOQ' : 'New BOQ'} subtitle={id ? boq?.boq_code : 'Give it a title, then add lines on the next screen.'} />
      <Card>
        <form onSubmit={submit} className="p-5 space-y-4">
          <Field label="Title">
            <Input required maxLength={200} placeholder="e.g. Tower A — civil works" value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="Description">
            <Textarea rows={3} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Project" hint="The client is taken from the project.">
              <Select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                <option value="">Not linked</option>
                {projects.data?.data.map((p) => <option key={p.id} value={p.id}>{p.project_code} · {p.name}</option>)}
              </Select>
            </Field>
            <Field label="Lead" hint="For a BOQ prepared before the project exists.">
              <Select value={leadId} onChange={(e) => setLeadId(e.target.value)}>
                <option value="">Not linked</option>
                {leads.data?.data.map((l) => <option key={l.id} value={l.id}>{l.lead_code} · {l.name}</option>)}
              </Select>
            </Field>
          </div>
          {error && <p className="text-sm text-[--rust]">{error}</p>}
          <div className="flex gap-2">
            <Button type="submit" variant="primary" disabled={createState.isLoading || updateState.isLoading || !title.trim()}>{id ? 'Save changes' : 'Create BOQ'}</Button>
            <Button type="button" variant="secondary" onClick={() => navigate(id ? `/boqs/${id}` : '/boqs')}>Cancel</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
