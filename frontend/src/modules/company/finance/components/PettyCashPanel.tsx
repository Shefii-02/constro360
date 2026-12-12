import { useState, type FormEvent } from 'react';
import { useGetPettyCashQuery, useRecordPettyCashMutation } from '../api/financeApi';
import { COST_CATEGORIES, type CostCategory } from '../types/finance.types';
import { Badge, Button, Card, EmptyState, ErrorState, Field, Input, LoadingState, Select, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import { formatMoney, humanize, today } from '../../shared/utils/format';
import { useFinancePermissions } from '../hooks/useFinancePermissions';
import { num, runWithToast } from './shared';

type EntryType = 'fund' | 'expense' | 'return';
const TONE = { fund: 'green', expense: 'rust', return: 'amber' } as const;

export function PettyCashPanel({ projectId }: { projectId?: number }) {
  const { canSubmitExpense } = useFinancePermissions();
  const { data, isLoading, isError } = useGetPettyCashQuery(projectId!, { skip: !projectId });
  const [record, { isLoading: saving }] = useRecordPettyCashMutation();
  const [form, setForm] = useState({ type: 'expense' as EntryType, amount: 0, category: 'site_expenses' as CostCategory, purpose: '', date: today() });

  if (!projectId) return <EmptyState title="Pick a project" hint="Petty cash is kept per site — choose a project above." />;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    runWithToast(
      () => record({ project_id: projectId, ...form, category: form.type === 'expense' ? form.category : null }).unwrap(),
      { fund: 'Cash added to site imprest', expense: 'Petty cash voucher recorded', return: 'Cash returned' }[form.type],
      () => setForm({ ...form, amount: 0, purpose: '' }),
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid md:grid-cols-3 gap-4">
        <Card>
          <p className="text-xs uppercase tracking-wide text-[--steel]">Cash in hand</p>
          <p className="font-display text-3xl font-semibold mt-1">{formatMoney(data?.balance ?? 0)}</p>
          <p className="text-xs text-[--steel] mt-2">Approved expenses paid via petty cash are deducted automatically.</p>
        </Card>
        {canSubmitExpense && (
          <Card className="md:col-span-2">
            <form onSubmit={submit} className="grid grid-cols-6 gap-2 items-end">
              <Field label="Entry">
                <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as EntryType })}>
                  <option value="expense">Spend</option>
                  <option value="fund">Add funds</option>
                  <option value="return">Return to HO</option>
                </Select>
              </Field>
              <Field label="Amount"><Input type="number" step="0.01" min={0.01} required value={form.amount || ''} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} /></Field>
              {form.type === 'expense' ? (
                <Field label="Category">
                  <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as CostCategory })}>
                    {COST_CATEGORIES.map((c) => <option key={c} value={c}>{humanize(c)}</option>)}
                  </Select>
                </Field>
              ) : <div />}
              <div className="col-span-2"><Field label="Purpose"><Input required value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} /></Field></div>
              <Field label="Date"><Input type="date" max={today()} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
              <div className="col-span-6 flex justify-end"><Button type="submit" disabled={saving}>Record</Button></div>
            </form>
          </Card>
        )}
      </div>
      {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load the petty cash ledger." /> : !data?.data.length ? (
        <EmptyState title="No petty cash entries" hint="Add funds to start the site imprest." />
      ) : (
        <Table>
          <Thead><tr><Th>Date</Th><Th>Voucher</Th><Th>Type</Th><Th>Category</Th><Th>Purpose</Th><Th>Amount</Th><Th>By</Th></tr></Thead>
          <Tbody>
            {data.data.map((e) => (
              <Tr key={e.id}>
                <Td>{e.date}</Td>
                <Td className="font-mono">{e.voucher_no}</Td>
                <Td><Badge tone={TONE[e.type]}>{e.type === 'expense' ? 'spend' : e.type}</Badge></Td>
                <Td className="capitalize">{humanize(e.category)}</Td>
                <Td>{e.purpose}{e.expense_id && <span className="text-[--steel]"> · expense #{e.expense_id}</span>}</Td>
                <Td className={`font-mono ${e.type === 'fund' ? 'text-[--green]' : ''}`}>{e.type === 'fund' ? '+' : '−'}{formatMoney(num(e.amount))}</Td>
                <Td>{e.handler?.name ?? '—'}</Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      )}
    </div>
  );
}
