import { useCompareVendorRatesQuery } from '../api/estimationApi';

export function VendorRateComparison({ boqId }: { boqId: number }) {
  const { data, isLoading } = useCompareVendorRatesQuery({ boqId });

  if (isLoading) return <div>Loading vendor comparison...</div>;

  return (
    <div className="rounded-xl border overflow-x-auto">
      <div className="p-4">
        <h3 className="font-semibold">Vendor Rate Comparison</h3>
        <p className="text-sm text-[--steel]">
          Compare the BOQ material rate against current vendor rates.
        </p>
      </div>

      <table className="w-full text-sm">
        <thead>
          <tr className="border-y bg-[--paper]">
            <th className="p-3 text-left">Material</th>
            <th className="p-3">Internal Rate</th>
            <th className="p-3 text-left">Vendors</th>
            <th className="p-3">Lowest</th>
          </tr>
        </thead>
        <tbody>
          {data?.data.map((row) => (
            <tr key={row.material_id} className="border-b">
              <td className="p-3">
                <div className="font-medium">{row.material_name}</div>
                <div className="text-xs text-[--steel]">{row.unit}</div>
              </td>

              <td className="p-3 text-right">
                ₹{row.internal_rate.toLocaleString('en-IN')}
              </td>

              <td className="p-3">
                <div className="space-y-1">
                  {row.vendors.map((vendor) => (
                    <div key={vendor.vendor_id} className="flex justify-between gap-8">
                      <span>{vendor.vendor_name}</span>
                      <span>₹{vendor.rate.toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>
              </td>

              <td className="p-3 text-right font-semibold">
                {row.lowest_vendor_rate != null
                  ? `₹${row.lowest_vendor_rate.toLocaleString('en-IN')}`
                  : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
