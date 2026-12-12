import { useEffect, useState, type FormEvent } from 'react';
import { useCreateCostCenterMutation, useGetBudgetQuery, useGetCostCentersQuery, useSaveBudgetMutation } from '../api/financeApi';
import { COST_CATEGORIES, type BudgetLine, type CostCategory } from '../types/finance.types';
import { Badge, Button, Card, CardHeader, EmptyState, ErrorState, Input, LoadingState, Select, StatCard, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import { formatMoney, humanize } from '../../shared/utils/format';
import { useFinancePermissions } from '../hooks/useFinancePermissions';
import { Bar, runWithToast } from './shared';

export function BudgetPanel({ projectId }: { projectId?: number }) {
  const { canManageBudget } = useFinancePermissions();
  const { data, isLoading, isError } = useGetBudgetQuery(projectId!, { skip: !projectId });
  const { data: centers } = useGetCostCentersQuery(projectId!, { skip: !projectId });
  const [save, { isLoading: saving }] = useSaveBudgetMutation();
  const [createCenter] = useCreateCostCenterMutation();
  const [lines, setLines] = useState<BudgetLine[]>([]);
  const [center, setCenter] = useState({ code: '', name: '' });

  useEffect(() => {
    if (data) setLines(data.data.lines.map((l) => ({ category: l.category, cost_center_id: l.cost_center_id, amount: Number(l.amount), notes: l.notes })));
  }, [data]);

  if (!projectId) return <EmptyState title="Pick a project" hint="Budgets are allocated per project — choose one above." />;
  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState message="Could not load the budget." />;

  const s = data.data.summary;
  const update = (i: number, patch: Partial<BudgetLine>) => setLines(lines.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  const addCenter = (e: FormEvent) => {
    e.preventDefault();
    runWithToast(() => createCenter({ project_id: projectId, ...center }).unwrap(), 'Cost center added', () => setCenter({ code: '', name: '' }));
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Approved budget (BOQ)" value={s.approved_budget === null ? 'Not linked' : formatMoney(s.approved_budget)} tone="navy" />
        <StatCard label="Allocated" value={formatMoney(s.allocated)} tone="navy" />
        <StatCard label="Actual cost" value={formatMoney(s.actual)} tone="amber" />
        <StatCard label="Remaining" value={formatMoney(s.variance)} tone={s.variance < 0 ? 'rust' : 'green'} />
      </div>

      <Card padded={false}>
        <div className="p-5 pb-0"><CardHeader title="Budget vs actual" meta="Actuals from approved expenses, purchase orders and contractor bills" /></div>
        {!s.rows.length ? <div className="p-5"><EmptyState title="No budget allocated yet" /></div> : (
          <Table>
            <Thead><tr><Th>Category</Th><Th>Budget</Th><Th>Actual</Th><Th>Variance</Th><Th>Used</Th></tr></Thead>
            <Tbody>
              {s.rows.map((r) => (
                <Tr key={r.category}>
                  <Td className="capitalize">{humanize(r.category)}</Td>
                  <Td>{formatMoney(r.budget)}</Td>
                  <Td>{formatMoney(r.actual)}</Td>
                  <Td className={r.variance < 0 ? 'text-[--rust] font-medium' : ''}>{formatMoney(r.variance)}</Td>
                  <Td className="w-56">
                    {r.utilization_percent === null ? <Badge tone="rust">unbudgeted</Badge> : (
                      <div className="flex items-center gap-2">
                        <Bar value={r.actual} max={r.budget} tone={r.utilization_percent > 100 ? 'rust' : r.utilization_percent > 85 ? 'amber' : 'navy'} />
                        <span className="font-mono text-xs w-12 text-right">{r.utilization_percent}%</span>
                      </div>
                    )}
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        )}
      </Card>

      {canManageBudget && (
        <div className="grid md:grid-cols-3 gap-4">
          <Card className="md:col-span-2">
            <CardHeader title="Allocate budget" meta="One line per category, optionally per cost center" />
            <div className="space-y-2">
              {lines.map((l, i) => (
                <div key={i} className="grid grid-cols-12 gap-2">
                  <div className="col-span-4">
                    <Select value={l.category} onChange={(e) => update(i, { category: e.target.value as CostCategory })}>
                      {COST_CATEGORIES.map((c) => <option key={c} value={c}>{humanize(c)}</option>)}
                    </Select>
                  </div>
                  <div className="col-span-4">
                    <Select value={l.cost_center_id ?? ''} onChange={(e) => update(i, { cost_center_id: e.target.value ? Number(e.target.value) : null })}>
                      <option value="">Whole project</option>
                      {centers?.data.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
                    </Select>
                  </div>
                  <div className="col-span-4"><Input type="number" min={0} step="1" value={l.amount || ''} onChange={(e) => update(i, { amount: Number(e.target.value) })} /></div>
                </div>
              ))}
              <div className="flex justify-between">
                <Button variant="ghost" onClick={() => setLines([...lines, { category: 'other', cost_center_id: null, amount: 0 }])}>+ Add line</Button>
                <Button disabled={saving || !lines.length} onClick={() => runWithToast(() => save({ projectId, lines }).unwrap(), 'Budget saved')}>Save budget</Button>
              </div>
            </div>
          </Card>
          <Card>
            <CardHeader title="Cost centers" />
            <ul className="text-sm space-y-1 mb-3">
              {centers?.data.map((c) => <li key={c.id}><span className="font-mono text-xs text-[--steel] mr-2">{c.code}</span>{c.name}</li>)}
              {!centers?.data.length && <li className="text-[--steel]">None yet.</li>}
            </ul>
            <form onSubmit={addCenter} className="space-y-2">
              <Input required placeholder="Code (e.g. STR)" value={center.code} onChange={(e) => setCenter({ ...center, code: e.target.value.toUpperCase() })} />
              <Input required placeholder="Name (e.g. Structure)" value={center.name} onChange={(e) => setCenter({ ...center, name: e.target.value })} />
              <Button type="submit" variant="secondary">Add cost center</Button>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
