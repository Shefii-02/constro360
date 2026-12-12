import { useDispatch } from 'react-redux';
import { useGetLabourersQuery } from '../api/labourApi';
import { selectLabourer } from '../store/labourUiSlice';

/** With `projectId`, shows that project's roster: labourers marked present there. */
export function LabourerList({ projectId }: { projectId?: number }) {
  const dispatch = useDispatch();
  const { data, isLoading, isError } = useGetLabourersQuery(projectId ? { project_id: projectId, per_page: 100 } : undefined);

  if (isLoading) return <div className="p-4 text-sm text-[--steel]">Loading labourers…</div>;
  if (isError) return <div className="p-4 text-sm text-[--rust] bg-[--rust-bg] rounded-lg">Could not load labourers.</div>;

  if (projectId && !data?.data.length) {
    return (
      <div className="p-6 text-sm text-[--steel] bg-white border border-[--line] rounded-xl">
        No labourers have been marked on this project yet. Use Mark Attendance to add the crew.
      </div>
    );
  }

  const th = 'py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]';
  const td = 'py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]';

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse bg-white border border-[--line] rounded-xl min-w-[640px]">
      <thead>
        <tr className="text-left border-b border-[--line] bg-[--paper]">
          <th className={th}>Name</th>
          <th className={th}>Skill</th>
          <th className={th}>Phone</th>
          {projectId && <th className={th}>Days on site</th>}
          {projectId && <th className={th}>Last on site</th>}
          <th className={th}>Status</th>
        </tr>
      </thead>
      <tbody>
        {data?.data.map((labourer) => {
          const skill = labourer.primary_skill?.name ?? labourer.skill_category?.name;
          const others = (labourer.skills ?? []).filter((s) => s.id !== labourer.primary_skill?.id).map((s) => s.name);
          return (
            <tr key={labourer.id} className="border-b border-[--line] hover:bg-[--paper] cursor-pointer transition-colors" onClick={() => dispatch(selectLabourer(labourer.id))}>
              <td className={td}>{labourer.name}</td>
              <td className={td}>{skill ? [skill, ...others].join(', ') : '—'}</td>
              <td className={td}>{labourer.phone ?? '—'}</td>
              {projectId && <td className={td}>{labourer.attendance_days ?? 0}</td>}
              {projectId && <td className={td}>{labourer.last_attended ? labourer.last_attended.slice(0, 10) : '—'}</td>}
              <td className={`${td} capitalize`}>{labourer.status}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
      </div>
  );
}
