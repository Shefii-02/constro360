import { useDispatch } from 'react-redux';
import { useGetPurchaseOrdersQuery, useApprovePurchaseOrderMutation } from '../api/procurementApi';
import { selectPo } from '../store/procurementUiSlice';
import { useProcurementPermissions } from '../hooks/useProcurementPermissions';
import { formatMoney } from '../../shared/utils/format';

export function PurchaseOrderList() {
  const dispatch = useDispatch();
  const { canApprovePO } = useProcurementPermissions();
  const { data, isLoading, isError } = useGetPurchaseOrdersQuery();
  const [approvePo, { isLoading: approving }] = useApprovePurchaseOrderMutation();

  if (isLoading) return <div className="p-4 text-sm text-[--steel]">Loading purchase orders…</div>;
  if (isError) return <div className="p-4 text-sm text-[--rust] bg-[--rust-bg] rounded-lg">Could not load purchase orders.</div>;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse bg-white border border-[--line] rounded-xl min-w-[640px]">
      <thead>
        <tr className="text-left border-b border-[--line] bg-[--paper]">
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">PO Number</th>
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Vendor</th>
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Status</th>
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Total</th>
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]" />
        </tr>
      </thead>
      <tbody>
        {data?.data.map((po) => (
          <tr key={po.id} className="border-b border-[--line] hover:bg-[--paper] cursor-pointer transition-colors" onClick={() => dispatch(selectPo(po.id))}>
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">{po.po_number}</td>
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">{po.vendor?.name ?? '—'}</td>
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line] capitalize">{po.status.replace(/_/g, ' ')}</td>
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">{formatMoney(Number(po.total_amount))}</td>
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">
              {canApprovePO && po.status === 'draft' && (
                <button
                  disabled={approving}
                  onClick={(e) => { e.stopPropagation(); approvePo(po.id); }}
                  className="text-[--green] text-xs font-medium"
                >
                  Approve & Send
                </button>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
      </div>
  );
}
