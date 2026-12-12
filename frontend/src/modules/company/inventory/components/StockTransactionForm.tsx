import { useState, type FormEvent } from 'react';
import { useRecordReceiptMutation, useRecordConsumptionMutation } from '../api/inventoryApi';

export function StockTransactionForm({ projectId, onSaved }: { projectId: number; onSaved?: () => void }) {
  const [recordReceipt, { isLoading: recording1 }] = useRecordReceiptMutation();
  const [recordConsumption, { isLoading: recording2 }] = useRecordConsumptionMutation();
  const [materialId, setMaterialId] = useState<number>(0);
  const [quantity, setQuantity] = useState<number>(0);
  const [mode, setMode] = useState<'receipt' | 'consumption'>('receipt');
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const payload = { project_id: projectId, material_id: materialId, quantity };
    try {
      if (mode === 'receipt') await recordReceipt(payload).unwrap();
      else await recordConsumption(payload).unwrap();
      onSaved?.();
    } catch (err: any) {
      setError(err?.data?.errors?.quantity?.[0] ?? err?.data?.message ?? 'Could not record transaction.');
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 max-w-sm bg-white border border-[--line] rounded-xl p-5 blueprint-card">
      <div className="flex gap-4 text-sm">
        <label>
          <input type="radio" checked={mode === 'receipt'} onChange={() => setMode('receipt')} /> Receipt
        </label>
        <label>
          <input type="radio" checked={mode === 'consumption'} onChange={() => setMode('consumption')} /> Consumption
        </label>
      </div>
      <div>
        <label className="block text-xs font-semibold text-[--steel] uppercase tracking-wide mb-1">Material ID</label>
        <input
          type="number"
          required
          value={materialId || ''}
          onChange={(e) => setMaterialId(Number(e.target.value))}
          className="mt-1.5 w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold text-[--steel] uppercase tracking-wide mb-1">Quantity</label>
        <input
          type="number"
          min={0.001}
          step="0.001"
          required
          value={quantity || ''}
          onChange={(e) => setQuantity(Number(e.target.value))}
          className="mt-1.5 w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow"
        />
      </div>

      {error && <p className="text-sm text-[--rust]">{error}</p>}

      <button
        type="submit"
        disabled={recording1 || recording2}
        className="bg-[--navy] hover:bg-[--navy-deep] text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 transition-colors"
      >
        Record {mode === 'receipt' ? 'Receipt' : 'Consumption'}
      </button>
    </form>
  );
}
