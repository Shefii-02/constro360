import { useState, type FormEvent } from 'react';
import { useCreateContractorMutation } from '../api/contractorApi';

export function ContractorForm({ onCreated }: { onCreated?: () => void }) {
  const [createContractor, { isLoading, error }] = useCreateContractorMutation();
  const [name, setName] = useState('');
  const [tradeType, setTradeType] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await createContractor({ name, trade_type: tradeType || undefined }).unwrap();
    onCreated?.();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 max-w-sm bg-white border border-[--line] rounded-xl p-5 blueprint-card">
      <div>
        <label className="block text-xs font-semibold text-[--steel] uppercase tracking-wide mb-1">Contractor Name *</label>
        <input required maxLength={150} value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5 w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow" />
      </div>
      <div>
        <label className="block text-xs font-semibold text-[--steel] uppercase tracking-wide mb-1">Trade Type</label>
        <input value={tradeType} onChange={(e) => setTradeType(e.target.value)} className="mt-1.5 w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow" placeholder="e.g. Electrical, Plumbing" />
      </div>

      {error && <p className="text-sm text-[--rust]">{(error as any)?.data?.message ?? 'Could not register contractor.'}</p>}

      <button type="submit" disabled={isLoading} className="bg-[--navy] hover:bg-[--navy-deep] text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 transition-colors">
        {isLoading ? 'Saving…' : 'Register Contractor'}
      </button>
    </form>
  );
}
