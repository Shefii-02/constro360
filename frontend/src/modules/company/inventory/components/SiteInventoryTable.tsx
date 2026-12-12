import { useGetSiteInventoryQuery } from '../api/inventoryApi';

export function SiteInventoryTable({ projectId }: { projectId: number }) {
  const { data, isLoading, isError } = useGetSiteInventoryQuery({ project_id: projectId });

  if (isLoading) return <div className="p-4 text-sm text-[--steel]">Loading stock…</div>;
  if (isError) return <div className="p-4 text-sm text-[--rust] bg-[--rust-bg] rounded-lg">Could not load site inventory.</div>;

  if (!data?.length) return <div className="p-6 text-sm text-[--steel] bg-white border border-[--line] rounded-xl">No stock recorded for this project yet.</div>;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse bg-white border border-[--line] rounded-xl min-w-[640px]">
      <thead>
        <tr className="text-left border-b border-[--line] bg-[--paper]">
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Code</th>
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Material</th>
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">On Hand</th>
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Unit</th>
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]" />
        </tr>
      </thead>
      <tbody>
        {data.filter((row) => row.material).map((row) => (
          <tr key={row.material.id} className="border-b border-[--line]">
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">{row.material.code}</td>
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">{row.material.name}</td>
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">{row.quantity_on_hand}</td>
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">{row.material.unit}</td>
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">
              {row.below_reorder_level && (
                <span className="text-xs text-[--rust] font-medium">Reorder</span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
      </div>
  );
}
