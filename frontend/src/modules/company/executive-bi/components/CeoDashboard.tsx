import { useGetCeoDashboardQuery } from '../api/executiveBiApi';

export function CeoDashboard() {
  const { data, isLoading, isError } = useGetCeoDashboardQuery();

  if (isLoading) return <div className="p-4 text-sm text-[--steel]">Loading…</div>;
  if (isError || !data) return <div className="p-4 text-sm text-[--rust] bg-[--rust-bg] rounded-lg">Could not load CEO dashboard.</div>;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      <div className="border  rounded-xl p-4 bg-white ">
        <div className="text-xs text-[--steel] uppercase tracking-wide font-mono">Total Invoiced</div>
        <div className="font-display text-xl font-semibold mt-1 text-[--ink]">{Number(data.total_invoiced).toFixed(2)}</div>
      </div>
      <div className="border  rounded-xl p-4 bg-white ">
        <div className="text-xs text-[--steel] uppercase tracking-wide font-mono">Total Collected</div>
        <div className="font-display text-xl font-semibold mt-1 text-[--ink]">{Number(data.total_collected).toFixed(2)}</div>
      </div>
      <div className="border  rounded-xl p-4 bg-white ">
        <div className="text-xs text-[--steel] uppercase tracking-wide font-mono">Gross Profitability</div>
        <div className={`text-xl font-semibold mt-1 ${Number(data.gross_profitability) >= 0 ? 'text-[--green]' : 'text-[--rust]'}`}>
          {Number(data.gross_profitability).toFixed(2)}
        </div>
      </div>
      <div className="border  rounded-xl p-4 bg-white ">
        <div className="text-xs text-[--steel] uppercase tracking-wide font-mono">Active Projects</div>
        <div className="font-display text-xl font-semibold mt-1 text-[--ink]">{data.active_projects}</div>
      </div>
    </div>
  );
}
