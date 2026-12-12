import { useGetTasksQuery, useUpdateTaskStatusMutation } from '../api/projectApi';
import type { TaskStatus } from '../types/project.types';

const COLUMNS: { key: TaskStatus; label: string }[] = [
  { key: 'open', label: 'Open' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'completed', label: 'Completed' },
];

/**
 * Simple kanban-style board for a project's tasks. Status change is a
 * click, not drag-and-drop — kept intentionally simple for the reference
 * build; swap in a DnD library later without touching the API layer.
 */
export function TaskBoard({ projectId }: { projectId: number }) {
  const { data, isLoading } = useGetTasksQuery({ project_id: projectId });
  const [updateStatus] = useUpdateTaskStatusMutation();

  if (isLoading) return <div className="p-4 text-sm text-[--steel]">Loading tasks…</div>;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {COLUMNS.map((col) => (
        <div key={col.key} className="bg-[--paper] border border-[--line] rounded-xl p-3">
          <h3 className="font-display text-sm font-semibold mb-2 text-[--ink]">{col.label}</h3>
          <div className="space-y-2">
            {data?.data.filter((t) => t.status === col.key).map((task) => (
              <div key={task.id} className="bg-white border border-[--line] rounded-lg p-2.5 text-sm blueprint-card">
                <div className="font-medium text-[--ink]">{task.title}</div>
                <div className="text-xs text-[--steel]">{task.assigned_to?.name ?? 'Unassigned'}</div>
                {col.key !== 'completed' && (
                  <button
                    className="text-xs text-[--navy] mt-1 font-medium"
                    onClick={() =>
                      updateStatus({
                        id: task.id,
                        status: col.key === 'open' ? 'in_progress' : 'completed',
                      })
                    }
                  >
                    Move to {col.key === 'open' ? 'In Progress' : 'Completed'} →
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
