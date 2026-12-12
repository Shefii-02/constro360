import { useGetEstimateAnalyticsQuery } from '../api/estimationApi';

export function CostAnalytics({ estimateId }: { estimateId: number }) {
  const { data, isLoading } = useGetEstimateAnalyticsQuery(estimateId);

  if (isLoading) return <div>Loading analytics...</div>;
  if (!data) return null;

  const cards = [
    ['Direct Cost', data.direct_cost],
    ['Material', data.material_cost],
    ['Labour', data.labour_cost],
    ['Equipment', data.equipment_cost],
    ['Overhead', data.overhead],
    ['Contingency', data.contingency],
    ['Profit', data.profit],
    ['Total', data.total],
    ['Vendor Saving Potential', data.vendor_saving_potential],
  ];

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold">Cost Analytics</h3>
        <p className="text-sm text-[--steel]">
          Cost composition and vendor optimization for this estimate.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {cards.map(([label, value]) => (
          <div key={String(label)} className="rounded-xl border p-4">
            <div className="text-xs text-[--steel]">{label}</div>
            <div className="mt-1 text-xl font-semibold">
              ₹{Number(value).toLocaleString('en-IN')}
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border p-5">
        <div className="mb-3 font-medium">Cost Distribution</div>
        <Metric label="Material" percent={data.material_percent} />
        <Metric label="Labour" percent={data.labour_percent} />
        <Metric label="Equipment" percent={data.equipment_percent} />
        <Metric label="Profit" percent={data.profit_percent} />
      </div>
    </div>
  );
}

function Metric({ label, percent }: { label: string; percent: number }) {
  return (
    <div className="mb-3">
      <div className="mb-1 flex justify-between text-sm">
        <span>{label}</span>
        <span>{Number(percent).toFixed(1)}%</span>
      </div>
      <div className="h-2 rounded-full bg-gray-100">
        <div
          className="h-2 rounded-full bg-[--navy]"
          style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
        />
      </div>
    </div>
  );
}
