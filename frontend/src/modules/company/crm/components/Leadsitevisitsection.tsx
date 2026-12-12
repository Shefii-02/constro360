import { useState } from 'react';

import { Button } from '../../shared/components/ui';
import { Drawer } from '../../shared/components/ui/drawer';

import {
  useGetSiteVisitsQuery,
  useDeleteSiteVisitMutation,
  useRestoreSiteVisitMutation,
  type SiteVisit,
} from '../api/siteVisitApi';

import { LeadSiteVisitForm } from './Leadsitevisitform';

// ASSUMPTION: real status values weren't confirmed for this table —
// unrecognized values just fall through to the default pill style.
const statusStyles: Record<string, string> = {
  scheduled: 'bg-[--amber]/10 text-[--amber]',
  completed: 'bg-[--green]/10 text-[--green]',
  cancelled: 'bg-[--steel]/10 text-[--steel]',
  rescheduled: 'bg-[--rust]/10 text-[--rust]',
};

export function LeadSiteVisitSection({ leadId }: { leadId: number }) {
  const { data, isLoading, isError, refetch } = useGetSiteVisitsQuery({ lead_id: leadId });

  const [isAdding, setIsAdding] = useState(false);
  const [editing, setEditing] = useState<SiteVisit | null>(null);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<number | null>(null);

  const [deleteVisit, { isLoading: isDeleting }] = useDeleteSiteVisitMutation();
  const [restoreVisit, { isLoading: isRestoring, originalArgs: restoringId }] =
    useRestoreSiteVisitMutation();

  const handleDelete = async (id: number) => {
    try {
      await deleteVisit(id).unwrap();
      setConfirmingDeleteId(null);
    } catch {
      // surface via app toast system
    }
  };

  const handleRestore = async (id: number) => {
    try {
      await restoreVisit(id).unwrap();
    } catch {
      // surface via app toast system
    }
  };

  return (
    <div className="bg-white border border-[--line] rounded-xl p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-[13.5px] font-semibold text-[--ink]">Site visits</h3>
        <Button variant="secondary" onClick={() => setIsAdding(true)}>
          + Schedule site visit
        </Button>
      </div>

      {isLoading && <p className="text-[12.5px] text-[--steel]">Loading…</p>}

      {isError && (
        <p className="text-[12.5px] text-[--rust]">
          Couldn&apos;t load site visits.{' '}
          <button onClick={() => refetch()} className="underline">
            Retry
          </button>
        </p>
      )}

      {!isLoading && !isError && data?.data.length === 0 && (
        <p className="text-[12.5px] text-[--steel]">No site visits scheduled yet.</p>
      )}

      <ul className="divide-y divide-[--line]">
        {data?.data.map((v) => (
          <li key={v.id} className="py-3">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[13.5px] font-medium text-[--ink]">{v.visit_code}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium ${
                      statusStyles[v.status] ?? 'bg-[--steel]/10 text-[--steel]'
                    }`}
                  >
                    {v.status}
                  </span>
                  {v.visit_type && <span className="text-[11px] text-[--steel]">{v.visit_type}</span>}
                </div>
                <p className="mt-0.5 text-[12px] text-[--steel]">
                  {new Date(v.visit_date).toLocaleDateString()}
                  {v.visit_time && <> · {v.visit_time}</>}
                  {v.location && <> · {v.location}</>}
                </p>
                {v.purpose && <p className="mt-1 text-[12.5px] text-[--ink]">{v.purpose}</p>}
                {(v.contact_name || v.contact_phone) && (
                  <p className="mt-1 text-[12px] text-[--steel]">
                    {v.contact_name}
                    {v.contact_name && v.contact_phone && ' · '}
                    {v.contact_phone}
                  </p>
                )}
                {v.site_observations && (
                  <p className="mt-1 text-[12.5px] text-[--steel] whitespace-pre-wrap">{v.site_observations}</p>
                )}
                {v.next_follow_up_date && (
                  <p className="mt-1 text-[12px] text-[--steel]">
                    Next follow-up: {new Date(v.next_follow_up_date).toLocaleDateString()}
                  </p>
                )}
              </div>

              <div className="flex flex-shrink-0 items-center gap-3 text-[12.5px]">
                {v.deleted_at ? (
                  <button
                    onClick={() => handleRestore(v.id)}
                    disabled={isRestoring && restoringId === v.id}
                    className="text-[--green] hover:underline disabled:opacity-50"
                  >
                    {isRestoring && restoringId === v.id ? 'Restoring…' : 'Restore'}
                  </button>
                ) : (
                  <>
                    <button onClick={() => setEditing(v)} className="text-[--ink] hover:underline">
                      Edit
                    </button>
                    {confirmingDeleteId === v.id ? (
                      <span className="flex items-center gap-2">
                        <span className="text-[--steel]">Delete?</span>
                        <button
                          onClick={() => handleDelete(v.id)}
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
                      <button onClick={() => setConfirmingDeleteId(v.id)} className="text-[--rust] hover:underline">
                        Delete
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>

      <Drawer
        open={isAdding}
        onClose={() => setIsAdding(false)}
        title="Schedule Site Visit"
        description="Record a planned or completed site visit for this lead."
      >
        <LeadSiteVisitForm leadId={leadId} onSaved={() => setIsAdding(false)} onCancel={() => setIsAdding(false)} />
      </Drawer>

      <Drawer
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Edit Site Visit"
        description="Update the details for this site visit."
      >
        {editing && (
          <LeadSiteVisitForm
            leadId={leadId}
            visit={editing}
            onSaved={() => setEditing(null)}
            onCancel={() => setEditing(null)}
          />
        )}
      </Drawer>
    </div>
  );
}