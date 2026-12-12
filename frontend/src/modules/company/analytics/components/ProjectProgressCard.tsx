import { useGetProjectProgressQuery, useGetBudgetVsActualQuery } from '../api/analyticsApi';

export function ProjectProgressCard({ projectId }: { projectId: number }) {
  const { data: progress, isLoading: loadingProgress } = useGetProjectProgressQuery(projectId);
  const { data: budget, isLoading: loadingBudget } = useGetBudgetVsActualQuery(projectId);

  if (loadingProgress || loadingBudget) return <div className="p-4 text-sm text-[--steel]">Loading analytics…</div>;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div className="border border-[--line] rounded-xl p-4 bg-white blueprint-card">
        <div className="text-xs text-[--steel] uppercase tracking-wide font-mono">Overall Progress</div>
        <div className="font-display text-2xl font-bold mt-1 text-[--ink]">{progress?.overall_percent_complete ?? 0}%</div>
        <div className="text-xs text-[--steel-light] mt-1">{progress?.activities_tracked ?? 0} activities tracked</div>
      </div>
      <div className="border border-[--line] rounded-xl p-4 bg-white blueprint-card">
        <div className="text-xs text-[--steel] uppercase tracking-wide font-mono">Budget Utilization</div>
        <div className="font-display text-2xl font-bold mt-1 text-[--ink]">{budget?.utilization_percent ?? '—'}%</div>
        <div className="text-xs text-[--steel-light] mt-1">
          {Number(budget?.actual_spend ?? 0).toFixed(2)} / {Number(budget?.total_budget ?? 0).toFixed(2)}
        </div>
      </div>
    </div>
  );
}
