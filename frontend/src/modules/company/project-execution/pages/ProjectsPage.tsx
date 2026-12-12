import { useState } from 'react';
import { ProjectList } from '../components/ProjectList';
import { ProjectForm } from '../components/ProjectForm';
import { useProjectPermissions } from '../hooks/useProjectPermissions';
import { Button, NotAvailableState, PageHeader } from '../../shared/components/ui';

export function ProjectsPage() {
  const { canViewProjects, canCreateProject } = useProjectPermissions();
  const [showForm, setShowForm] = useState(false);

  if (!canViewProjects) return <NotAvailableState feature="Project Execution" />;

  return (
    <div className="p-6 lg:p-8 space-y-5 ">
      <PageHeader
        title="Projects"
        subtitle="Run active site execution from kickoff to closeout."
        action={
          canCreateProject && (
            <Button variant={showForm ? 'secondary' : 'primary'} onClick={() => setShowForm((v) => !v)}>
              {showForm ? 'Close' : 'New Project'}
            </Button>
          )
        }
      />

      {showForm && canCreateProject && <ProjectForm onCreated={() => setShowForm(false)} />}

      <ProjectList />
    </div>
  );
}
