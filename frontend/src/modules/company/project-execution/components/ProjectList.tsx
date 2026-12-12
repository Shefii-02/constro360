import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { formatMoney } from '../../shared/utils/format';
import type { RootState } from '../../../../store';
import { useGetProjectsQuery } from '../api/projectApi';

export function ProjectList() {
  const navigate = useNavigate();
  const filters = useSelector((s: RootState) => s.projectUi.filters);
  const { data, isLoading, isError } = useGetProjectsQuery(filters);

  if (isLoading) return <div className="p-4 text-sm text-[--steel]">Loading projects…</div>;
  if (isError) return <div className="p-4 text-sm text-[--rust] bg-[--rust-bg] rounded-lg">Could not load projects.</div>;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse bg-white border border-[--line] rounded-xl min-w-[640px]">
      <thead>
        <tr className="text-left border-b border-[--line] bg-[--paper]">
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Code</th>
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Name</th>
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Client</th>
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Contract Value</th>
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Budget</th>
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Status</th>
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">PM</th>
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Tasks</th>
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Issues</th>
        </tr>
      </thead>
      <tbody>
        {data?.data.map((project) => (
          <tr
            key={project.id}
            className="border-b border-[--line] hover:bg-[--paper] cursor-pointer transition-colors"
            onClick={() => navigate(`/projects/${project.id}`)}
          >
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">{project.project_code}</td>
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">{project.name}</td>
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">{project.client?.name ?? '—'}</td>
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">{formatMoney(project.contract_value != null ? Number(project.contract_value) : null)}</td>
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">{formatMoney(project.budget_amount != null ? Number(project.budget_amount) : null)}</td>
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line] capitalize">{(project.status ?? '').replace(/_/g, ' ')}</td>
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">{project.project_manager?.name ?? 'Unassigned'}</td>
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">{project.tasks_count ?? 0}</td>
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">{project.issues_count ?? 0}</td>
          </tr>
        ))}
      </tbody>
    </table>
      </div>
  );
}
