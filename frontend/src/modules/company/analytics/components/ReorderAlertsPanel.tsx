import { useGetReorderAlertsQuery } from '../api/analyticsApi';

export function ReorderAlertsPanel({ projectId }: { projectId: number }) {
  const { data, isLoading } = useGetReorderAlertsQuery(projectId);

  if (isLoading) return null;
  if (!data || data.length === 0) return <div className="text-sm text-[--steel]">No materials below reorder level.</div>;

  return (
    <div className="border border-[--line] rounded-xl p-4 bg-white blueprint-card">
      <div className="text-sm font-semibold mb-2 text-[--ink]">Reorder Alerts</div>
      <ul className="text-sm space-y-1">
        {data.map((row) => (
          <li key={row.material_id} className="text-[--rust]">
            {row.material_name}: {row.quantity_on_hand} on hand (reorder at {row.reorder_level})
          </li>
        ))}
      </ul>
    </div>
  );
}
