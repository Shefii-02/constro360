import { useGetPayablesQuery, useGetProfitAndLossQuery, useGetProjectProfitabilityQuery, useGetReceivablesQuery } from '../api/financeApi';
import { Badge, Card, CardHeader, ErrorState, LoadingState, StatCard, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import { formatMoney, humanize } from '../../shared/utils/format';
import { Bar } from './shared';

export function FinanceOverview({ projectId }: { projectId?: number }) {
  const pl = useGetProfitAndLossQuery(projectId ? { project_id: projectId } : undefined);
  const ar = useGetReceivablesQuery(projectId ? { project_id: projectId } : undefined);
  const ap = useGetPayablesQuery(projectId ? { project_id: projectId } : undefined);
  const prof = useGetProjectProfitabilityQuery();

  if (pl.isLoading) return <LoadingState label="Loading financials…" />;
  if (pl.isError || !pl.data) return <ErrorState message="Could not load the profit & loss report." />;

  const p = pl.data.data;
  const costMax = Math.max(1, ...Object.values(p.costs));
  const profitRows = (prof.data?.data ?? []).filter((r) => !projectId || r.project_id === projectId);

  return (
    <div className="space-y-5">
      <p className="text-xs text-[--steel] font-mono">Financial year to date · {p.period.from} → {p.period.to}</p>
      {!!p.draft_count && (
        <p className="text-xs text-[--amber] bg-[--amber-bg] rounded-lg px-3 py-2">
          {p.draft_count} draft invoice{p.draft_count > 1 ? 's' : ''} worth {formatMoney(p.draft_invoiced ?? 0)} not counted in revenue — send them to include.
        </p>
      )}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Revenue (invoiced, pre-GST)" value={formatMoney(p.revenue)} tone="navy" />
        <StatCard label="Cost" value={formatMoney(p.total_cost)} tone="amber" />
        <StatCard
          label={`Gross profit${p.margin_percent !== null ? ` · ${p.margin_percent}%` : ''}`}
          value={formatMoney(p.gross_profit)}
          tone={p.gross_profit >= 0 ? 'green' : 'rust'}
        />
        <StatCard label="Receivables / payables" value={`${formatMoney(ar.data?.data.total)} / ${formatMoney(ap.data?.data.total)}`} tone="navy" />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader title="Cost breakdown" meta="Approved expenses, purchase orders and contractor bills" />
          <ul className="space-y-2.5">
            {Object.entries(p.costs).filter(([, v]) => v > 0).map(([k, v]) => (
              <li key={k}>
                <div className="flex justify-between text-[13px] mb-1"><span className="capitalize">{humanize(k)}</span><span className="font-mono text-[--steel]">{formatMoney(v)}</span></div>
                <Bar value={v} max={costMax} />
              </li>
            ))}
            {p.total_cost === 0 && <li className="text-sm text-[--steel]">No costs booked in this period.</li>}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Receivables aging" meta="Outstanding client invoices by days past due" />
          {ar.data && (
            <ul className="space-y-2.5">
              {Object.entries(ar.data.data.aging).map(([k, v]) => (
                <li key={k}>
                  <div className="flex justify-between text-[13px] mb-1">
                    <span>{k === 'current' ? 'Not yet due' : `${k.replace('_plus', '+').replace('_', '–')} days overdue`}</span>
                    <span className="font-mono text-[--steel]">{formatMoney(v)}</span>
                  </div>
                  <Bar value={v} max={Math.max(1, ar.data!.data.total)} tone={k === 'current' ? 'green' : k === '1_30' ? 'amber' : 'rust'} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card padded={false}>
        <div className="p-5 pb-0"><CardHeader title="Project profitability" meta="Invoiced value vs cost to date" /></div>
        <Table>
          <Thead><tr><Th>Project</Th><Th>Budget</Th><Th>Cost</Th><Th>Budget used</Th><Th>Invoiced</Th><Th>Collected</Th><Th>Profit</Th><Th>Margin</Th></tr></Thead>
          <Tbody>
            {profitRows.map((r) => (
              <Tr key={r.project_id}>
                <Td><span className="font-mono text-xs text-[--steel] mr-2">{r.code}</span>{r.name}</Td>
                <Td>{formatMoney(r.budget)}</Td>
                <Td>{formatMoney(r.cost)}</Td>
                <Td>{r.budget_used_percent === null ? '—' : <Badge tone={r.budget_used_percent > 100 ? 'rust' : r.budget_used_percent > 85 ? 'amber' : 'green'}>{r.budget_used_percent}%</Badge>}</Td>
                <Td>{formatMoney(r.invoiced)}</Td>
                <Td>{formatMoney(r.collected)}</Td>
                <Td className={r.profit < 0 ? 'text-[--rust]' : ''}>{formatMoney(r.profit)}</Td>
                <Td>{r.margin_percent === null ? '—' : `${r.margin_percent}%`}</Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      </Card>
    </div>
  );
}
