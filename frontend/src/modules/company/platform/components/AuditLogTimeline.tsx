import { useGetAuditLogsForEntityQuery } from '../api/platformApi';

/**
 * Embed this in any entity's detail view — e.g. <AuditLogTimeline
 * entityType="leads" entityId={lead.id} /> on the Lead detail page —
 * rather than visiting as a standalone page. Same "embedded, not
 * routed" pattern as ApprovalActionButtons from Module 11.
 */
export function AuditLogTimeline({ entityType, entityId }: { entityType: string; entityId: number }) {
  const { data, isLoading } = useGetAuditLogsForEntityQuery({ entity_type: entityType, entity_id: entityId });

  if (isLoading) return <div className="text-sm text-[--steel]">Loading history…</div>;
  if (!data?.data.length) return <div className="text-sm text-[--steel]">No recorded changes.</div>;

  return (
    <ul className="text-xs text-[--steel] space-y-2">
      {data.data.map((log) => (
        <li key={log.id} className="border-l-2 border-[--line] pl-3">
          <span className="font-medium text-[--ink]">{log.action}</span> by {log.user?.name ?? 'system'} on{' '}
          {new Date(log.created_at).toLocaleString()}
        </li>
      ))}
    </ul>
  );
}
