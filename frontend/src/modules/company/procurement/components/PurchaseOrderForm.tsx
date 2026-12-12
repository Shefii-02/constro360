import { useState, type FormEvent } from 'react';
import { useCreatePurchaseOrderMutation } from '../api/procurementApi';
import type { PoItemInput } from '../types/procurement.types';

export function PurchaseOrderForm({ requisitionId, onCreated }: { requisitionId: number; onCreated?: () => void }) {
  const [createPo, { isLoading, error }] = useCreatePurchaseOrderMutation();
  const [vendorId, setVendorId] = useState<number>(0);
  const [items, setItems] = useState<PoItemInput[]>([{ material_id: 0, quantity: 0, rate: 0 }]);

  const update = (i: number, patch: Partial<PoItemInput>) =>
    setItems((its) => its.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));

  const total = items.reduce((sum, i) => sum + (i.quantity * i.rate || 0), 0);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await createPo({ requisition_id: requisitionId, vendor_id: vendorId, items }).unwrap();
    onCreated?.();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label className="block text-xs font-semibold text-[--steel] uppercase tracking-wide mb-1">Vendor ID</label>
        <input
          type="number"
          required
          value={vendorId || ''}
          onChange={(e) => setVendorId(Number(e.target.value))}
          className="mt-1.5 w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow"
        />
      </div>

      <table className="w-full text-sm">
        <thead>
          <tr className="text-left border-b border-[--line] bg-[--paper]">
            <th className="py-1.5 pr-2 text-[13px] text-[--ink]">Material ID</th>
            <th className="py-1.5 pr-2 text-[13px] text-[--ink]">Qty</th>
            <th className="py-1.5 pr-2 text-[13px] text-[--ink]">Rate</th>
            <th className="py-1.5 pr-2 text-[13px] text-[--ink]">Amount</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, i) => (
            <tr key={i}>
              <td className="py-1.5 pr-2 text-[13px] text-[--ink]">
                <input type="number" required value={item.material_id || ''} onChange={(e) => update(i, { material_id: Number(e.target.value) })} className="w-20 border border-[--line] rounded-lg px-2 py-1 text-sm" />
              </td>
              <td className="py-1.5 pr-2 text-[13px] text-[--ink]">
                <input type="number" min={0.001} step="0.001" required value={item.quantity || ''} onChange={(e) => update(i, { quantity: Number(e.target.value) })} className="w-20 border border-[--line] rounded-lg px-2 py-1 text-sm" />
              </td>
              <td className="py-1.5 pr-2 text-[13px] text-[--ink]">
                <input type="number" min={0} step="0.01" required value={item.rate || ''} onChange={(e) => update(i, { rate: Number(e.target.value) })} className="w-24 border border-[--line] rounded-lg px-2 py-1 text-sm" />
              </td>
              <td className="py-1.5 pr-2 text-[13px] text-[--ink]">{(item.quantity * item.rate || 0).toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button" onClick={() => setItems((its) => [...its, { material_id: 0, quantity: 0, rate: 0 }])} className="text-[--navy] text-sm font-medium hover:underline">
        + Add item
      </button>

      <div className="text-sm font-medium text-right">Total: {total.toFixed(2)}</div>

      {error && <p className="text-sm text-[--rust]">{(error as any)?.data?.message ?? 'Could not create PO.'}</p>}

      <button type="submit" disabled={isLoading} className="bg-[--navy] hover:bg-[--navy-deep] text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 transition-colors">
        {isLoading ? 'Saving…' : 'Create Purchase Order'}
      </button>
    </form>
  );
}
