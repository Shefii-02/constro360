import { useState } from 'react';
import { useUpdateLeadStatusMutation } from '../api/leadApi';
import { useLeadPermissions } from '../hooks/useLeadPermissions';
import { Button } from '../../shared/components/ui';
import type { Lead, LeadStatus } from '../types/lead.types';

const STAGES: { key: LeadStatus; label: string }[] = [
  { key: 'new', label: 'New' },
  { key: 'contacted', label: 'Contacted' },
  { key: 'qualified', label: 'Qualified' },
  { key: 'boq_estimate', label: 'Prepare Boq/Estimate' },
  { key: 'proposal_sent', label: 'Proposal Sent' },
  { key: 'negotiation', label: 'Negotiation' },
  { key: 'won', label: 'Won' },
];

interface LeadPipelineProps {
  lead: Lead;
}

export function LeadPipeline({ lead }: LeadPipelineProps) {
  const { canEditPipeline, canSeeLostReason } = useLeadPermissions();
  const [updateStatus, { isLoading }] = useUpdateLeadStatusMutation();
  const [lostReasonPrompt, setLostReasonPrompt] = useState(false);
  const [lostReason, setLostReason] = useState('');

  const isLost = lead.status === 'lost';
  const currentIndex = STAGES.findIndex((s) => s.key === lead.status);

  async function moveTo(status: LeadStatus) {
    if (!canEditPipeline || isLoading) return;
    await updateStatus({ id: lead.id, payload: { status } }).unwrap();
  }

  async function confirmLost() {
    await updateStatus({ id: lead.id, payload: { status: 'lost', lost_reason: lostReason || undefined } }).unwrap();
    setLostReasonPrompt(false);
    setLostReason('');
  }

  return (
    <div>
      {isLost ? (
        <div className="flex items-center justify-between bg-[--rust-bg] border border-[--rust]/30 rounded-lg px-4 py-3">
          <div>
            <p className="text-[13px] font-medium text-[--rust]">Marked as lost</p>
            {canSeeLostReason && lead.lost_reason && <p className="text-[12.5px] text-[--steel] mt-0.5">{lead.lost_reason}</p>}
          </div>
          {canEditPipeline && (
            <Button variant="secondary" onClick={() => moveTo('new')} disabled={isLoading}>
              Reopen
            </Button>
          )}
        </div>
      ) : (
        <div className="flex items-center">
          {STAGES.map((stage, i) => {
            const isDone = i < currentIndex;
            const isCurrent = i === currentIndex;
            const isClickable = canEditPipeline && !isLoading && i !== currentIndex;
            return (
              <div key={stage.key} className="flex items-center flex-1 last:flex-none">
                <button
                  disabled={!isClickable}
                  onClick={() => moveTo(stage.key)}
                  className={`flex flex-col items-center gap-1.5 ${isClickable ? 'cursor-pointer' : 'cursor-default'}`}
                >
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-semibold border-2 transition-colors ${
                      isCurrent
                        ? 'bg-[--navy] border-[--navy] text-white'
                        : isDone
                          ? 'bg-[--green] border-[--green] text-white'
                          : 'bg-white border-[--line] text-[--steel]'
                    }`}
                  >
                    {isDone ? '✓' : i + 1}
                  </span>
                  <span className={`text-[11px] whitespace-nowrap ${isCurrent ? 'text-[--ink] font-medium' : 'text-[--steel]'}`}>
                    {stage.label}
                  </span>
                </button>
                {i < STAGES.length - 1 && <div className={`flex-1 h-[2px] mx-1 ${isDone ? 'bg-[--green]' : 'bg-[--line]'}`} />}
              </div>
            );
          })}
        </div>
      )}

      {canEditPipeline && !isLost && (
        <div className="mt-3 flex justify-end">
          {!lostReasonPrompt ? (
            <button onClick={() => setLostReasonPrompt(true)} className="text-[12px] text-[--rust] hover:underline">
              Mark as lost
            </button>
          ) : (
            <div className="flex items-center gap-2 w-full">
              <input
                value={lostReason}
                onChange={(e) => setLostReason(e.target.value)}
                placeholder={canSeeLostReason ? 'Reason (optional)' : undefined}
                className="flex-1 border border-[--line] rounded-lg px-3 py-1.5 text-[12.5px]"
              />
              <Button variant="secondary" onClick={() => setLostReasonPrompt(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={confirmLost} disabled={isLoading}>
                Confirm
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}