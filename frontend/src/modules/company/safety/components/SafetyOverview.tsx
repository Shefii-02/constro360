import { useGetComplianceReportQuery } from '../api/safetyApi';
import { Card, CardHeader, ErrorState, LoadingState, StatCard } from '../../shared/components/ui';
import { humanize } from './labels';

function Breakdown({ title, rows }: { title: string; rows: Record<string, number> }) {
  const entries = Object.entries(rows);
  const max = Math.max(1, ...entries.map(([, v]) => v));

  return (
    <Card>
      <CardHeader title={title} />
      {entries.length === 0 ? (
        <p className="text-sm text-[--steel]">Nothing recorded in this period.</p>
      ) : (
        <ul className="space-y-2.5">
          {entries.map(([k, v]) => (
            <li key={k}>
              <div className="flex justify-between text-[13px] mb-1">
                <span className="capitalize text-[--ink]">{humanize(k)}</span>
                <span className="font-mono text-[--steel]">{v}</span>
              </div>
              <div className="h-1.5 rounded-full bg-[--paper]">
                <div className="h-1.5 rounded-full bg-[--navy]" style={{ width: `${(v / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function SafetyOverview({ projectId }: { projectId?: number }) {
  const { data, isLoading, isError } = useGetComplianceReportQuery(projectId ? { project_id: projectId } : undefined);

  if (isLoading) return <LoadingState label="Loading safety summary…" />;
  if (isError || !data) return <ErrorState message="Could not load the safety compliance report." />;

  const r = data.data;
  const ppe = r.ppe.compliance_percent;

  return (
    <div className="space-y-5">
      <p className="text-xs text-[--steel] font-mono">
        Period {r.period.from} → {r.period.to}
      </p>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Days without lost-time injury"
          value={r.days_without_lti ?? 'No LTI on record'}
          tone="green"
        />
        <StatCard label="Open incidents" value={r.incidents.open} tone={r.incidents.open > 0 ? 'rust' : 'green'} />
        <StatCard label="Avg. audit score" value={`${r.audits.average_score}%`} tone={r.audits.average_score >= 80 ? 'green' : 'amber'} />
        <StatCard label="PPE compliance" value={ppe === null ? '—' : `${ppe}%`} tone={ppe !== null && ppe < 90 ? 'amber' : 'navy'} />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Incidents (period)" value={r.incidents.total} tone="navy" />
        <StatCard label="Injuries" value={r.incidents.injuries} tone={r.incidents.injuries ? 'rust' : 'navy'} />
        <StatCard label="Training man-hours" value={r.training.man_hours} tone="navy" />
        <StatCard
          label="Certificates expired / expiring"
          value={`${r.certifications.expired} / ${r.certifications.expiring_30_days}`}
          tone={r.certifications.expired ? 'rust' : 'amber'}
        />
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        <Breakdown title="Incidents by type" rows={r.incidents.by_type as Record<string, number>} />
        <Breakdown title="Incidents by severity" rows={r.incidents.by_severity as Record<string, number>} />
      </div>
    </div>
  );
}
