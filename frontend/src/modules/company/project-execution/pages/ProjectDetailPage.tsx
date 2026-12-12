import { Link, useNavigate, useParams } from 'react-router-dom';
import { useState } from 'react';
import { useDeleteProjectMutation, useGetProjectQuery, useUpdateProjectStatusMutation } from '../api/projectApi';
import { ProjectForm } from '../components/ProjectForm';
import ConfirmModal from '../../shared/components/ConfirmModal';
import { ScheduleTab } from '../components/ScheduleTab';
import { MilestonesTab } from '../components/MilestonesTab';
import { ProjectCalendar } from '../components/ProjectCalendar';
import { SnagsTab } from '../components/SnagsTab';
import { HandoverTab } from '../components/HandoverTab';
import { TeamTab } from '../components/TeamTab';
import { TasksTab } from '../components/TasksTab';
import { LibraryTab } from '../../dms/components/LibraryTab';
import { DailyReportsTab } from '../../mobile/components/DailyReportsTab';
import { Tabs } from '../../clients/components/Tabs';
import { useSelector } from 'react-redux';
import type { RootState } from '../../../../store';
import { useProjectPermissions } from '../hooks/useProjectPermissions';
import type { ProjectStatus } from '../types/project.types';
import { Badge, Button, Card, ErrorState, LoadingState, NotAvailableState, PageHeader } from '../../shared/components/ui';
import { runWithToast } from '../../finance/components/shared';

// Mirrors Project::STATUS_FLOW on the server.
const NEXT_STATUS: Record<ProjectStatus, { status: ProjectStatus; label: string }[]> = {
  planning: [{ status: 'active', label: 'Start project' }, { status: 'cancelled', label: 'Cancel' }],
  active: [{ status: 'on_hold', label: 'Put on hold' }, { status: 'completed', label: 'Mark completed' }, { status: 'cancelled', label: 'Cancel' }],
  on_hold: [{ status: 'active', label: 'Resume' }, { status: 'cancelled', label: 'Cancel' }],
  completed: [],
  cancelled: [],
};

const tone = { planning: 'neutral', active: 'green', on_hold: 'amber', completed: 'green', cancelled: 'rust' } as const;

const AREAS = [
  ['inventory', 'Inventory'], ['labour', 'Labour'], ['documents', 'Documents'],
  ['quality', 'Quality'], ['safety', 'Safety'], ['analytics', 'Analytics'],
] as const;

export function ProjectDetailPage() {
  const { projectId } = useParams();
  const id = Number(projectId);
  const navigate = useNavigate();
  const { canViewProjects } = useProjectPermissions();
  const { data: project, isLoading, isError, error } = useGetProjectQuery(id, { skip: !id });
  const [setStatus, { isLoading: changing }] = useUpdateProjectStatusMutation();
  const [removeProject, removeState] = useDeleteProjectMutation();
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState('overview');
  const documentsEnabled = useSelector((st: RootState) => st.featureAccess.modules['DMS'] === true);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!canViewProjects) return <NotAvailableState feature="Project Execution" />;
  if (isLoading) return <div className="p-6 lg:p-8"><LoadingState label="Loading project…" /></div>;

  if (isError || !project) {
    const notFound = !id || (error as { status?: number } | undefined)?.status === 404;
    return (
      <div className="p-6 lg:p-8 space-y-4">
        <ErrorState message={notFound ? 'This project does not exist.' : "Couldn't load this project."} />
        <Button variant="secondary" onClick={() => navigate('/projects')}>Back to projects</Button>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 space-y-5 max-w-6xl">
      <div className="text-xs text-[--steel]"><Link to="/projects" className="hover:underline">Projects</Link> / {project.project_code}</div>
      <PageHeader
        title={<span className="flex items-center gap-3">{project.name}<Badge tone={tone[project.status] ?? 'neutral'}>{(project.status ?? '').replace(/_/g, ' ')}</Badge></span>}
        subtitle={[project.project_code, project.client?.name, project.site_address].filter(Boolean).join(' · ')}
        action={
          <div className="flex flex-wrap gap-2 justify-end">
            <Button variant="secondary" onClick={() => setEditing((v) => !v)}>{editing ? 'Close editor' : 'Edit'}</Button>
            {(NEXT_STATUS[project.status] ?? []).map((n) => (
              <Button
                key={n.status}
                variant={n.status === 'cancelled' ? 'danger' : 'secondary'}
                disabled={changing}
                onClick={() => runWithToast(() => setStatus({ id, status: n.status }).unwrap(), `Project ${n.status.replace(/_/g, ' ')}`)}
              >
                {n.label}
              </Button>
            ))}
            <Button variant="danger" onClick={() => setConfirmDelete(true)}>Delete</Button>
          </div>
        }
      />

      {editing && <ProjectForm project={project} onSaved={() => setEditing(false)} />}
      <ConfirmModal
        open={confirmDelete}
        title="Delete project?"
        confirmText="Delete"
        loading={removeState.isLoading}
        message="This is blocked while the project has invoices. Consider cancelling it instead."
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => runWithToast(() => removeProject(id).unwrap(), 'Project deleted', () => navigate('/projects'))}
      />

      <Tabs
        activeKey={tab}
        onChange={setTab}
        tabs={[
          { key: 'overview', label: 'Overview', content: (
            <div className="space-y-5">
      <Card>
        <dl className="grid grid-cols-2 md:grid-cols-5 gap-4 p-4 text-sm">
          <div><dt className="text-[--steel] text-xs">Project manager</dt><dd>{project.project_manager?.name ?? 'Unassigned'}</dd></div>
          <div><dt className="text-[--steel] text-xs">Start</dt><dd>{project.start_date ?? '—'}</dd></div>
          <div><dt className="text-[--steel] text-xs">End</dt><dd>{project.end_date ?? '—'}</dd></div>
          <div><dt className="text-[--steel] text-xs">Contract value</dt><dd>{project.contract_value != null ? `₹${Number(project.contract_value).toLocaleString('en-IN')}` : '—'}</dd></div>
          <div><dt className="text-[--steel] text-xs">Budget</dt><dd>{project.budget_amount != null ? `₹${Number(project.budget_amount).toLocaleString('en-IN')}` : '—'}</dd></div>
        </dl>
      </Card>

      <div className="flex flex-wrap gap-2">
        {AREAS.map(([path, label]) => (
          <Link key={path} to={`/projects/${id}/${path}`} className="px-3 py-1.5 text-sm border border-[--line] rounded-lg bg-white hover:bg-[--paper]">{label}</Link>
        ))}
      </div>

            </div>
          ) },
          { key: 'calendar', label: 'Calendar', content: <ProjectCalendar projectId={id} onGo={setTab} /> },
          { key: 'tasks', label: 'Tasks', content: <TasksTab projectId={id} /> },
          { key: 'reports', label: 'Daily reports', content: <DailyReportsTab projectId={id} /> },
          { key: 'schedule', label: 'Schedule', content: <ScheduleTab projectId={id} /> },
          { key: 'milestones', label: 'Milestones', content: <MilestonesTab projectId={id} /> },
          { key: 'team', label: 'Team', badge: project.team?.length, content: <TeamTab projectId={id} /> },
          { key: 'snags', label: 'Snags', content: <SnagsTab projectId={id} /> },
          { key: 'handover', label: 'Handover', content: <HandoverTab projectId={id} /> },
          { key: 'documents', label: 'Documents', content: documentsEnabled ? <LibraryTab projectId={id} /> : <NotAvailableState feature="Document Management" /> },
        ]}
      />
    </div>
  );
}
