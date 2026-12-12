import { useState } from 'react';

import { Button } from '../../shared/components/ui';
import { Drawer } from '../../shared/components/ui/drawer';

import {
  useGetLeadFollowUpsQuery,
  useDeleteLeadFollowUpMutation,
  useRestoreLeadFollowUpMutation,
  useCompleteLeadFollowUpMutation,
  type LeadFollowUp,
  type LeadFollowUpStatus,
} from '../api/leadFollowUpApi';

import { LeadFollowUpForm } from './leadFollowUpForm';

const statusStyles: Record<LeadFollowUpStatus, string> = {
  pending: 'bg-[--amber]/10 text-[--amber]',
  completed: 'bg-[--green]/10 text-[--green]',
  cancelled: 'bg-[--steel]/10 text-[--steel]',
  overdue: 'bg-[--rust]/10 text-[--rust]',
};

const typeLabels: Record<string, string> = {
  call: 'Call',
  whatsapp: 'WhatsApp',
  email: 'Email',
  meeting: 'Meeting',
  site_visit: 'Site visit',
};

export function LeadFollowUpSection({ leadId }: { leadId: number }) {
  const { data, isLoading, isError, refetch } = useGetLeadFollowUpsQuery({ lead_id: leadId });

  const [isAdding, setIsAdding] = useState(false);
  const [editing, setEditing] = useState<LeadFollowUp | null>(null);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<number | null>(null);
  const [completingId, setCompletingId] = useState<number | null>(null);
  const [outcomeDraft, setOutcomeDraft] = useState('');

  const [deleteFollowUp, { isLoading: isDeleting }] = useDeleteLeadFollowUpMutation();
  const [restoreFollowUp, { isLoading: isRestoring, originalArgs: restoringId }] =
    useRestoreLeadFollowUpMutation();
  const [completeFollowUp, { isLoading: isCompleting }] = useCompleteLeadFollowUpMutation();

  const handleDelete = async (id: number) => {
    try {
      await deleteFollowUp(id).unwrap();
      setConfirmingDeleteId(null);
    } catch {
      // surface via app toast system
    }
  };

  const handleRestore = async (id: number) => {
    try {
      await restoreFollowUp(id).unwrap();
    } catch {
      // surface via app toast system
    }
  };

  const handleComplete = async (id: number) => {
    try {
      await completeFollowUp({ id, outcome: outcomeDraft.trim() || undefined }).unwrap();
      setCompletingId(null);
      setOutcomeDraft('');
    } catch {
      // surface via app toast system
    }
  };

  return (
    <div className="bg-white border border-[--line] rounded-xl p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-[13.5px] font-semibold text-[--ink]">Follow-ups</h3>
        <Button variant="secondary" onClick={() => setIsAdding(true)}>
          + Schedule follow-up
        </Button>
      </div>

      {isLoading && <p className="text-[12.5px] text-[--steel]">Loading…</p>}

      {isError && (
        <p className="text-[12.5px] text-[--rust]">
          Couldn&apos;t load follow-ups.{' '}
          <button onClick={() => refetch()} className="underline">
            Retry
          </button>
        </p>
      )}

      {!isLoading && !isError && data?.data.length === 0 && (
        <p className="text-[12.5px] text-[--steel]">No follow-ups scheduled yet.</p>
      )}

      <ul className="divide-y divide-[--line]">
        {data?.data.map((f) => (
          <li key={f.id} className="py-3">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[13.5px] font-medium text-[--ink]">{f.subject}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium ${statusStyles[f.status]}`}>
                    {f.status}
                  </span>
                </div>
                <p className="mt-0.5 text-[12px] text-[--steel]">
                  {typeLabels[f.type] ?? f.type} · {new Date(f.scheduled_at).toLocaleString()}
                  {f.reminder_enabled && f.reminder_at && (
                    <> · reminder {new Date(f.reminder_at).toLocaleString()}</>
                  )}
                </p>
                {f.notes && <p className="mt-1 text-[12.5px] text-[--ink] whitespace-pre-wrap">{f.notes}</p>}
                {f.outcome && (
                  <p className="mt-1 text-[12.5px] text-[--steel]">
                    <span className="font-medium text-[--ink]">Outcome:</span> {f.outcome}
                  </p>
                )}
              </div>

              <div className="flex flex-shrink-0 items-center gap-3 text-[12.5px]">
                {f.deleted_at ? (
                  <button
                    onClick={() => handleRestore(f.id)}
                    disabled={isRestoring && restoringId === f.id}
                    className="text-[--green] hover:underline disabled:opacity-50"
                  >
                    {isRestoring && restoringId === f.id ? 'Restoring…' : 'Restore'}
                  </button>
                ) : (
                  <>
                    {f.status === 'pending' && (
                      <button onClick={() => setCompletingId(f.id)} className="text-[--green] hover:underline">
                        Mark done
                      </button>
                    )}
                    <button onClick={() => setEditing(f)} className="text-[--ink] hover:underline">
                      Edit
                    </button>
                    {confirmingDeleteId === f.id ? (
                      <span className="flex items-center gap-2">
                        <span className="text-[--steel]">Delete?</span>
                        <button
                          onClick={() => handleDelete(f.id)}
                          disabled={isDeleting}
                          className="font-medium text-[--rust] hover:underline disabled:opacity-50"
                        >
                          Yes
                        </button>
                        <button onClick={() => setConfirmingDeleteId(null)} className="text-[--steel] hover:underline">
                          No
                        </button>
                      </span>
                    ) : (
                      <button onClick={() => setConfirmingDeleteId(f.id)} className="text-[--rust] hover:underline">
                        Delete
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {completingId === f.id && (
              <div className="mt-3 rounded-lg border border-[--line] bg-[--paper] p-3">
                <label className="block">
                  <span className="mb-1 block text-[12px] font-medium text-[--steel]">
                    Outcome <span className="font-normal text-[--steel]/60">(optional)</span>
                  </span>
                  <textarea
                    value={outcomeDraft}
                    onChange={(e) => setOutcomeDraft(e.target.value)}
                    rows={2}
                    className="w-full rounded-lg border border-[--line] px-3 py-2 text-[13px] focus:border-[--steel] focus:outline-none"
                  />
                </label>
                <div className="mt-2 flex justify-end gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setCompletingId(null);
                      setOutcomeDraft('');
                    }}
                  >
                    Cancel
                  </Button>
                  <Button variant="primary" onClick={() => handleComplete(f.id)} disabled={isCompleting}>
                    {isCompleting ? 'Saving…' : 'Mark as done'}
                  </Button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>

      <Drawer
        open={isAdding}
        onClose={() => setIsAdding(false)}
        title="Schedule Follow-up"
        description="Add a call, message, meeting, or site visit reminder for this lead."
      >
        <LeadFollowUpForm leadId={leadId} onSaved={() => setIsAdding(false)} onCancel={() => setIsAdding(false)} />
      </Drawer>

      <Drawer
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Edit Follow-up"
        description="Update the details for this follow-up."
      >
        {editing && (
          <LeadFollowUpForm
            leadId={leadId}
            followUp={editing}
            onSaved={() => setEditing(null)}
            onCancel={() => setEditing(null)}
          />
        )}
      </Drawer>
    </div>
  );
}