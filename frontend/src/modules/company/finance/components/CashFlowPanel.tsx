import { useGetCashFlowQuery, useGetPayablesQuery, useGetReceivablesQuery } from '../api/financeApi';
import { Badge, Card, CardHeader, ErrorState, LoadingState, StatCard, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import { formatMoney, humanize } from '../../shared/utils/format';

export function CashFlowPanel({ projectId }: { projectId?: number }) {
  const scope = projectId ? { project_id: projectId } : undefined;
  const cf = useGetCashFlowQuery(scope);
  const ar = useGetReceivablesQuery(scope);
  const ap = useGetPayablesQuery(scope);

  if (cf.isLoading) return <LoadingState label="Loading cash flow…" />;
  if (cf.isError || !cf.data) return <ErrorState message="Could not load cash flow." />;

  const c = cf.data.data;
  const max = Math.max(1, ...c.months.flatMap((m) => [m.inflow, m.outflow]));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-4">
        <StatCard label="Cash in (6 months)" value={formatMoney(c.total_inflow)} tone="green" />
        <StatCard label="Cash out (6 months)" value={formatMoney(c.total_outflow)} tone="amber" />
        <StatCard label="Net cash flow" value={formatMoney(c.net)} tone={c.net >= 0 ? 'green' : 'rust'} />
      </div>

      <Card>
        <CardHeader title="Monthly cash flow" meta="Collections vs expenses, site imprest, contractor bills and wages" />
        <div className="flex items-end gap-4 h-44 pt-2">
          {c.months.map((m) => (
            <div key={m.month} className="flex-1 flex flex-col items-center gap-1">
              <div className="flex items-end gap-1 h-36 w-full justify-center">
                <div title={`In ${formatMoney(m.inflow)}`} className="w-1/3 rounded-t bg-[--green]" style={{ height: `${(m.inflow / max) * 100}%` }} />
                <div title={`Out ${formatMoney(m.outflow)}`} className="w-1/3 rounded-t bg-[--rust]" style={{ height: `${(m.outflow / max) * 100}%` }} />
              </div>
              <span className="font-mono text-[10.5px] text-[--steel]">{m.month}</span>
            </div>
          ))}
        </div>
        <div className="flex gap-4 text-xs text-[--steel] mt-2">
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[--green]" /> Cash in</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[--rust]" /> Cash out</span>
        </div>
      </Card>

      <Table>
        <Thead><tr><Th>Month</Th><Th>In</Th><Th>Expenses</Th><Th>Petty cash</Th><Th>Contractors</Th><Th>Wages</Th><Th>Net</Th><Th>Cumulative</Th></tr></Thead>
        <Tbody>
          {c.months.map((m) => (
            <Tr key={m.month}>
              <Td className="font-mono">{m.month}</Td>
              <Td>{formatMoney(m.inflow)}</Td>
              <Td>{formatMoney(m.outflow_breakdown.expenses)}</Td>
              <Td>{formatMoney(m.outflow_breakdown.petty_cash)}</Td>
              <Td>{formatMoney(m.outflow_breakdown.contractor_bills)}</Td>
              <Td>{formatMoney(m.outflow_breakdown.wages)}</Td>
              <Td className={m.net < 0 ? 'text-[--rust]' : 'text-[--green]'}>{formatMoney(m.net)}</Td>
              <Td className="font-mono">{formatMoney(m.cumulative)}</Td>
            </Tr>
          ))}
        </Tbody>
      </Table>

      <div className="grid md:grid-cols-2 gap-4">
        <Card padded={false}>
          <div className="p-5 pb-0"><CardHeader title={`Receivables · ${formatMoney(ar.data?.data.total)}`} /></div>
          <Table>
            <Thead><tr><Th>Invoice</Th><Th>Client</Th><Th>Balance</Th><Th>Overdue</Th></tr></Thead>
            <Tbody>
              {ar.data?.data.invoices.map((i) => (
                <Tr key={i.id}>
                  <Td className="font-mono">{i.invoice_number}</Td>
                  <Td>{i.client}</Td>
                  <Td>{formatMoney(i.balance)}</Td>
                  <Td>{i.days_overdue ? <Badge tone={i.days_overdue > 60 ? 'rust' : 'amber'}>{i.days_overdue} days</Badge> : <Badge tone="green">not due</Badge>}</Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </Card>
        <Card padded={false}>
          <div className="p-5 pb-0"><CardHeader title={`Payables · ${formatMoney(ap.data?.data.total)}`} meta="Approved contractor bills, open POs, pending wages" /></div>
          <Table>
            <Thead><tr><Th>Type</Th><Th>Reference</Th><Th>Party</Th><Th>Amount</Th></tr></Thead>
            <Tbody>
              {ap.data?.data.items.map((p) => (
                <Tr key={`${p.type}-${p.id}`}>
                  <Td className="capitalize">{humanize(p.type)}</Td>
                  <Td className="font-mono text-xs">{p.reference}</Td>
                  <Td>{p.party ?? '—'}</Td>
                  <Td>{formatMoney(p.amount)}</Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </Card>
      </div>
    </div>
  );
}
