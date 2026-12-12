import { useState, type FormEvent } from 'react';
import { useCreateProposalMutation } from '../api/proposalApi';
import type { CreateProposalPayload } from '../types/proposal.types';

export function ProposalForm({ leadId, boqId, onCreated }: { leadId: number; boqId?: number; onCreated?: () => void }) {
  const [createProposal, { isLoading, error }] = useCreateProposalMutation();
  const [scopeOfWork, setScopeOfWork] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const payload: CreateProposalPayload = { lead_id: leadId, boq_id: boqId, scope_of_work: scopeOfWork };
    await createProposal(payload).unwrap();
    onCreated?.();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-md bg-white border border-[--line] rounded-xl p-5 blueprint-card">
      <div>
        <label className="block text-xs font-semibold text-[--steel] uppercase tracking-wide mb-1">Scope of Work</label>
        <textarea
          value={scopeOfWork}
          onChange={(e) => setScopeOfWork(e.target.value)}
          rows={4}
          className="mt-1.5 w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy] focus:ring-2 focus:ring-[--navy]/10 transition-shadow"
        />
      </div>

      {error && (
        <p className="text-sm text-[--rust]">{(error as any)?.data?.message ?? 'Could not create proposal.'}</p>
      )}

      <button
        type="submit"
        disabled={isLoading}
        className="bg-[--navy] hover:bg-[--navy-deep] text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 transition-colors"
      >
        {isLoading ? 'Saving…' : 'Create Proposal'}
      </button>
    </form>
  );
}
