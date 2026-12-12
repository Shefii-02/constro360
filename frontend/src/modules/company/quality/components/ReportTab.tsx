import { useState } from 'react';
import { useGetQualityReportQuery } from '../api/qualityApi';
import { Badge, Button, EmptyState, ErrorState, Input, LoadingState, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import { ProjectSelect } from '../../shared/components/ProjectSelect';
import { KpiTile } from '../../shared/components/charts/charts';
import { humanize, today } from '../../shared/utils/format';

import { isoDate } from '../../shared/utils/format';
const sevTone = { critical: 'rust', major: 'amber', minor: 'navy' } as const;

export function ReportTab({ projectId }: { projectId?: number }) {
  const d0 = new Date(); d0.setMonth(d0.getMonth() - 2); d0.setDate(1);
  const [from, setFrom] = useState(isoDate(d0));
  const [to, setTo] = useState(today());
  const [pid, setPid] = useState<number | undefined>(projectId);
  const { data, isLoading, isError } = useGetQualityReportQuery({ project_id: projectId ?? pid, from, to });
  const r = data?.data;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2 print:hidden">
        <label className="text-xs text-[--steel]">From<Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="text-xs text-[--steel]">To<Input type="date" value={to} max={today()} onChange={(e) => setTo(e.target.value)} /></label>
        {!projectId && <div className="w-64"><ProjectSelect allowAll value={pid} onChange={setPid} /></div>}
        <Button variant="secondary" className="ml-auto" onClick={() => window.print()}>Print / save PDF</Button>
      </div>
      {isLoading ? <LoadingState /> : isError || !r ? <ErrorState message="Could not build the report." /> : (
        <div className="space-y-5">
          <div><h2 className="font-display text-lg font-semibold">Quality compliance report</h2><p className="text-xs text-[--steel]">{r.from} → {r.to}</p></div>
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
            <KpiTile label="Inspections" value={r.totals.inspections} /><KpiTile label="Passed" value={r.totals.passed} tone="good" /><KpiTile label="Conditional" value={r.totals.conditional} tone="warning" />
            <KpiTile label="Failed" value={r.totals.failed} tone={r.totals.failed ? 'critical' : 'good'} /><KpiTile label="NCRs raised" value={r.totals.ncrs} /><KpiTile label="NCRs closed" value={r.totals.ncrs_closed} tone="good" />
          </div>
          <div className="space-y-2"><h3 className="font-display text-[15px] font-semibold">Results by checklist</h3>
            {!r.by_checklist.length ? <EmptyState title="No completed inspections in this period" /> : (
              <Table><Thead><tr><Th>Checklist</Th><Th>Type</Th><Th>Total</Th><Th>Pass</Th><Th>Conditional</Th><Th>Fail</Th><Th>Pass rate</Th><Th>Avg score</Th></tr></Thead>
                <Tbody>{r.by_checklist.map((c, i) => <Tr key={i}><Td>{c.name}</Td><Td className="capitalize">{humanize(c.type)}</Td><Td>{c.total}</Td><Td>{c.passed}</Td><Td>{c.conditional}</Td><Td className={Number(c.failed) ? 'text-[--rust] font-medium' : ''}>{c.failed}</Td><Td>{Math.round((Number(c.passed) / Number(c.total)) * 100)}%</Td><Td>{c.avg_score ?? '—'}</Td></Tr>)}</Tbody></Table>
            )}</div>
          <div className="space-y-2"><h3 className="font-display text-[15px] font-semibold">NCR register</h3>
            {!r.ncrs.length ? <EmptyState title="No NCRs in this period" /> : (
              <Table><Thead><tr><Th>No.</Th><Th>Title</Th><Th>Project</Th><Th>Severity</Th><Th>Category</Th><Th>Raised</Th><Th>Closed</Th><Th>Status</Th></tr></Thead>
                <Tbody>{r.ncrs.map((n) => <Tr key={n.ncr_no}><Td>{n.ncr_no}</Td><Td className="max-w-[240px]">{n.title}</Td><Td>{n.project}</Td><Td><Badge tone={sevTone[n.severity]}>{n.severity}</Badge></Td><Td className="capitalize">{humanize(n.category)}</Td><Td>{n.created_at.slice(0, 10)}</Td><Td>{n.closed_at?.slice(0, 10) ?? '—'}</Td><Td className="capitalize">{humanize(n.status)}</Td></Tr>)}</Tbody></Table>
            )}</div>
        </div>
      )}
    </div>
  );
}
