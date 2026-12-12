import { Link } from 'react-router-dom';
import { Badge } from './ui';

/** Approval-engine progress attached to a record by the backend's ApprovalGate. */
export interface ApprovalSummary {
  request_id: number;
  status: 'pending' | 'escalated' | 'approved' | 'rejected' | 'cancelled';
  current_level: number;
  levels: number;
  level_name: string | null;
  due_at: string | null;
}

export const isInApproval = (a?: ApprovalSummary | null) => !!a && (a.status === 'pending' || a.status === 'escalated');

/** Compact "Level 1/2 · Finance" chip linking to the Approvals inbox. */
export function ApprovalProgress({ approval }: { approval?: ApprovalSummary | null }) {
  if (!approval) return null;
  if (!isInApproval(approval)) {
    return <span className="text-[11px] text-[--steel]">via workflow #{approval.request_id}</span>;
  }
  const overdue = approval.due_at && new Date(approval.due_at.replace(' ', 'T') + 'Z') < new Date();

  return (
    <Link to="/approvals" onClick={(e) => e.stopPropagation()} title="Open the Approvals inbox">
      <Badge tone={approval.status === 'escalated' || overdue ? 'rust' : 'amber'}>
        {approval.status === 'escalated' ? 'escalated · ' : ''}level {approval.current_level}/{approval.levels}
        {approval.level_name ? ` · ${approval.level_name}` : ''}
      </Badge>
    </Link>
  );
}
