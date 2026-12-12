import { useDispatch } from 'react-redux';
import { useGetContractorsQuery } from '../api/contractorApi';
import { selectContractor } from '../store/contractorUiSlice';
import { useContractorPermissions } from '../hooks/useContractorPermissions';

export function ContractorList() {
  const dispatch = useDispatch();
  const { canSeeRatings } = useContractorPermissions();
  const { data, isLoading, isError } = useGetContractorsQuery();

  if (isLoading) return <div className="p-4 text-sm text-[--steel]">Loading contractors…</div>;
  if (isError) return <div className="p-4 text-sm text-[--rust] bg-[--rust-bg] rounded-lg">Could not load contractors.</div>;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse bg-white border border-[--line] rounded-xl min-w-[640px]">
      <thead>
        <tr className="text-left border-b border-[--line] bg-[--paper]">
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Name</th>
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Trade</th>
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Status</th>
          {canSeeRatings && <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Rating</th>}
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Work Orders</th>
        </tr>
      </thead>
      <tbody>
        {data?.data.map((contractor) => (
          <tr key={contractor.id} className="border-b border-[--line] hover:bg-[--paper] cursor-pointer transition-colors" onClick={() => dispatch(selectContractor(contractor.id))}>
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">{contractor.name}</td>
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">{contractor.trade_type ?? '—'}</td>
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line] capitalize">{contractor.status}</td>
            {canSeeRatings && (
              <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">{contractor.average_rating != null ? Number(contractor.average_rating).toFixed(1) : '—'}</td>
            )}
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">{contractor.work_orders_count ?? 0}</td>
          </tr>
        ))}
      </tbody>
    </table>
      </div>
  );
}
