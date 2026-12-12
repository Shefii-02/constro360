import { useGetAiAlertsQuery, useResolveAiAlertMutation } from '../api/executiveBiApi';

const SEVERITY_COLORS: Record<string, string> = {
  info: 'text-[--navy]',
  warning: 'text-[--amber-dark]',
  critical: 'text-[--rust]',
};

export function AiAlertsList() {
  const { data, isLoading } = useGetAiAlertsQuery();
  const [resolve, { isLoading: resolving }] = useResolveAiAlertMutation();

  if (isLoading) return <div className="p-4 text-sm text-[--steel]">Loading alerts…</div>;
  if (!data?.data.length) return <div className="text-sm text-[--steel]">No active alerts.</div>;

  return (
    <ul className="space-y-2">
      {data.data.map((alert) => (
        <li key={alert.id} className="border border-[--line] rounded-lg p-3 flex items-center justify-between bg-white">
          <div>
            <span className={`text-xs uppercase font-medium ${SEVERITY_COLORS[alert.severity]}`}>{alert.severity}</span>
            <p className="text-sm mt-1">{alert.message}</p>
          </div>
          <button disabled={resolving} onClick={() => resolve(alert.id)} className="text-xs text-[--steel] hover:text-[--ink]">
            Resolve
          </button>
        </li>
      ))}
    </ul>
  );
}
