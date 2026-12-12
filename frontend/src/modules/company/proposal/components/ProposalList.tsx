import { useDispatch } from 'react-redux';
import { useGetProposalsQuery, useSendProposalMutation } from '../api/proposalApi';
import { selectProposal } from '../store/proposalUiSlice';
import { useProposalPermissions } from '../hooks/useProposalPermissions';

const STATUS_COLORS: Record<string, string> = {
  draft: 'text-[--steel]',
  sent: 'text-[--navy]',
  approved: 'text-[--green]',
  rejected: 'text-[--rust]',
};

export function ProposalList({ leadId }: { leadId?: number }) {
  const dispatch = useDispatch();
  const { canSendProposal } = useProposalPermissions();
  const { data, isLoading, isError } = useGetProposalsQuery(leadId ? { lead_id: leadId } : undefined);
  const [sendProposal, { isLoading: sending }] = useSendProposalMutation();

  if (isLoading) return <div className="p-4 text-sm text-[--steel]">Loading proposals…</div>;
  if (isError) return <div className="p-4 text-sm text-[--rust] bg-[--rust-bg] rounded-lg">Could not load proposals.</div>;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse bg-white border border-[--line] rounded-xl min-w-[640px]">
      <thead>
        <tr className="text-left border-b border-[--line] bg-[--paper]">
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Code</th>
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Version</th>
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">Status</th>
          <th className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]" />
        </tr>
      </thead>
      <tbody>
        {data?.data.map((p) => (
          <tr key={p.id} className="border-b border-[--line] hover:bg-[--paper] cursor-pointer transition-colors" onClick={() => dispatch(selectProposal(p.id))}>
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">{p.proposal_code}</td>
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">v{p.version}</td>
            <td className={`py-3 pr-4 text-[13px] font-medium capitalize ${STATUS_COLORS[p.status]}`}>{p.status}</td>
            <td className="py-3 pr-4 text-[13px] text-[--ink] border-b border-[--line]">
              {canSendProposal && p.status === 'draft' && (
                <button
                  disabled={sending}
                  onClick={(e) => { e.stopPropagation(); sendProposal(p.id); }}
                  className="text-[--navy] text-xs font-medium"
                >
                  Send to client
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
