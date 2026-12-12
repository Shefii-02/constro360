import { useState } from 'react';
import {
  useCreateProposalFromEstimateMutation,
  useSendProposalMutation,
} from '../api/estimationApi';
import type { Proposal } from '../types/estimation.types';

export function ProposalFromEstimate({
  estimateId,
  clientEmail,
}: {
  estimateId: number;
  clientEmail?: string;
}) {
  const [title, setTitle] = useState('Steel Infrastructure Auditorium Construction Proposal');
  const [scope, setScope] = useState(
    'Complete construction from foundation to structural, architectural, MEP, auditorium interior/exterior and external development works. Specialized packages may be executed through approved subcontractors under the main contractor.',
  );
  const [paymentTerms, setPaymentTerms] = useState(
    '10% advance; milestone payments against agreed construction progress.',
  );
  const [terms, setTerms] = useState(
    'Proposal valid for 30 days. Variations and additional client-requested work are valued separately.',
  );
  const [proposal, setProposal] = useState<Proposal | null>(null);

  const [createProposal, { isLoading: creating }] =
    useCreateProposalFromEstimateMutation();
  const [sendProposal, { isLoading: sending }] =
    useSendProposalMutation();

  async function generate() {
    const result = await createProposal({
      estimateId,
      data: {
        title,
        scope_of_work: scope,
        payment_terms: paymentTerms,
        terms_conditions: terms,
      },
    }).unwrap();

    setProposal(result);
  }

  async function send() {
    if (!proposal) return;

    await sendProposal({
      proposalId: proposal.id,
      data: {
        email: clientEmail,
        message:
          'Please find attached our construction proposal/quotation for your review.',
      },
    }).unwrap();

    window.alert('Proposal sent successfully.');
  }

  return (
    <div className="space-y-4 rounded-xl border p-5">
      <div>
        <h3 className="text-lg font-semibold">
          Client Proposal / Quotation
        </h3>
        <p className="text-sm text-[--steel]">
          Generated from the approved estimate. Internal rates and profit details
          are not exposed unless your API explicitly includes them.
        </p>
      </div>

      <label className="block text-sm">
        Proposal Title
        <input
          className="mt-1 w-full rounded-lg border px-3 py-2"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>

      <label className="block text-sm">
        Scope of Work
        <textarea
          rows={5}
          className="mt-1 w-full rounded-lg border px-3 py-2"
          value={scope}
          onChange={(e) => setScope(e.target.value)}
        />
      </label>

      <label className="block text-sm">
        Payment Terms
        <textarea
          className="mt-1 w-full rounded-lg border px-3 py-2"
          value={paymentTerms}
          onChange={(e) => setPaymentTerms(e.target.value)}
        />
      </label>

      <label className="block text-sm">
        Terms & Conditions
        <textarea
          className="mt-1 w-full rounded-lg border px-3 py-2"
          value={terms}
          onChange={(e) => setTerms(e.target.value)}
        />
      </label>

      <div className="flex gap-2">
        <button
          onClick={generate}
          disabled={creating}
          className="rounded-lg bg-[--navy] px-4 py-2 text-white"
        >
          {creating ? 'Generating...' : 'Generate Proposal Document'}
        </button>

        {proposal && (
          <button
            onClick={send}
            disabled={sending}
            className="rounded-lg border px-4 py-2"
          >
            {sending ? 'Sending...' : 'Send to Client'}
          </button>
        )}
      </div>

      {proposal && (
        <div className="rounded-lg bg-[--paper] p-4 text-sm">
          <div><strong>Proposal:</strong> {proposal.proposal_number}</div>
          <div><strong>Revision:</strong> V{proposal.revision}</div>
          <div><strong>Amount:</strong> ₹{proposal.total_amount.toLocaleString('en-IN')}</div>
          <div><strong>Status:</strong> {proposal.status}</div>
          {proposal.document_url && (
            <a
              href={proposal.document_url}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-block text-[--navy] underline"
            >
              Open Proposal PDF
            </a>
          )}
        </div>
      )}
    </div>
  );
}
