import { useState } from 'react';
import { useDeleteLeadActivityMutation, useGetLeadActivitiesQuery } from '../api/leadApi';
import { Badge, EmptyState } from '../../shared/components/ui';
import { Drawer } from '../../shared/components/ui/drawer';
import { LeadActivityForm } from './Leadactivityform';
import type { ActivityType, LeadActivity } from '../types/lead.types';

interface LeadActivityTimelineProps {
  leadId: number;
}

const TYPE_ICON: Record<ActivityType, string> = {
  call: '📞',
  whatsapp: '💬',
  email: '✉️',
  meeting: '🤝',
  site_visit: '📍',
  note: '📝',
  followup: '🔁',
  reminder: '⏰',
};

// ASSUMPTION: confirm 'amber' is a valid Badge tone (only 'rust'/'navy' were
// seen in the files shared) — swap otherwise.
const PRIORITY_TONE: Record<string, 'rust' | 'amber' | 'navy'> = {
  high: 'rust',
  medium: 'amber',
  low: 'navy',
};

export function LeadActivityTimeline({ leadId }: LeadActivityTimelineProps) {
  const { data: activities, isLoading } = useGetLeadActivitiesQuery(leadId);
  const [deleteActivity] = useDeleteLeadActivityMutation();
  const [formOpen, setFormOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<LeadActivity | undefined>(undefined);

  function openEdit(activity: LeadActivity) {
    setEditingActivity(activity);
    setFormOpen(true);
  }

  async function handleDelete(activity: LeadActivity) {
    if (window.confirm('Delete this activity?')) {
      await deleteActivity({ leadId, activityId: activity.id }).unwrap();
    }
  }

  return (
    <div>
      {isLoading && <p className="text-sm text-[--steel]">Loading activities…</p>}
      {!isLoading && activities?.length === 0 && <EmptyState title="No activity logged yet." />}

      <div className="space-y-3">
        {activities?.map((activity) => (
          <div key={activity.id} className="border border-[--line] rounded-lg p-3 flex items-start gap-3">
            <span className="text-lg leading-none">{TYPE_ICON[activity.type]}</span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[13px] font-medium text-[--ink]">{activity.subject || activity.type.replace('_', ' ')}</span>
                {activity.outcome && <Badge tone="navy">{activity.outcome.replace(/_/g, ' ')}</Badge>}
                <Badge tone={PRIORITY_TONE[activity.priority] ?? 'navy'}>{activity.priority}</Badge>
              </div>
              <p className="text-[12px] text-[--steel] mt-0.5">
                {activity.activity_at && activity.activity_at}
                {activity.assigned_to && ` · By ${activity.assigned_to.name}`}
                {activity.next_follow_up_at && ` · Next follow-up ${activity.next_follow_up_at}`}
              </p>
              {activity.description && <p className="text-[12.5px] text-[--ink] mt-1">{activity.description}</p>}
              {activity.attachment_path && (
                <a
                  href={activity.attachment_path}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11.5px] text-[--navy] hover:underline mt-1 inline-block"
                >
                  📎 View attachment
                </a>
              )}
            </div>
            <div className="flex items-center gap-2 flex-shrink-0 text-[12px]">
              <button onClick={() => openEdit(activity)} className="text-[--navy] hover:underline">
                Edit
              </button>
              <button onClick={() => handleDelete(activity)} className="text-[--rust] hover:underline">
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      <Drawer
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingActivity ? 'Edit Activity' : 'Add Lead Activity'}
        description="Log a call, meeting, site visit, or other interaction for this lead."
      >
        <LeadActivityForm
          leadId={leadId}
          activity={editingActivity}
          onSaved={() => setFormOpen(false)}
          onCancel={() => setFormOpen(false)}
        />
      </Drawer>
    </div>
  );
}