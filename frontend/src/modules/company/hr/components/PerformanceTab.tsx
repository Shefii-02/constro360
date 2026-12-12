import { useState, type FormEvent } from 'react';
import { useDeleteReviewMutation, useGetEmployeesQuery, useGetReviewsQuery, useSaveReviewMutation } from '../api/hrApi';
import type { PerformanceReview } from '../types/hr.types';
import { Button, EmptyState, ErrorState, Field, Input, LoadingState, Select, StatusBadge, Table, Tbody, Td, Textarea, Th, Thead, Tr } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { ChartCard, HBarChart, NoData, SERIES } from '../../shared/components/charts/charts';
import { runWithToast } from '../../finance/components/shared';

export function PerformanceTab({ isAdmin }: { isAdmin: boolean }) {
  const { data, isLoading, isError } = useGetReviewsQuery();
  const [del] = useDeleteReviewMutation();
  const [edit, setEdit] = useState<PerformanceReview | 'new' | null>(null);
  const dist = [1, 2, 3, 4, 5].map((r) => ({ rating: `${r} ★`, count: (data?.data ?? []).filter((x) => Math.round(Number(x.rating)) === r).length }));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h3 className="text-[13.5px] font-semibold">Performance reviews</h3><Button onClick={() => setEdit('new')}>+ New review</Button></div>
      {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load reviews." /> : !data?.data.length ? <EmptyState title="No reviews yet" hint="Start a review cycle for your team." /> : (
        <div className="grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <Table>
              <Thead><tr><Th>Employee</Th><Th>Period</Th><Th>Rating</Th><Th>Reviewer</Th><Th>Status</Th><Th /></tr></Thead>
              <Tbody>{data.data.map((r) => (
                <Tr key={r.id}><Td>{r.employee}<span className="block text-xs text-[--steel]">{r.employee_code}</span></Td><Td>{r.period}</Td><Td>{r.rating ?? '—'}</Td><Td>{r.reviewer ?? '—'}</Td><Td><StatusBadge status={r.status === 'acknowledged' ? 'approved' : r.status} /></Td>
                  <Td className="space-x-3 whitespace-nowrap text-xs"><button className="text-[--navy] font-medium" onClick={() => setEdit(r)}>Open</button>{isAdmin && <button className="text-[--rust] font-medium" onClick={() => { if (confirm('Delete review?')) runWithToast(() => del(r.id).unwrap(), 'Review deleted'); }}>Delete</button>}</Td></Tr>
              ))}</Tbody>
            </Table>
          </div>
          <ChartCard title="Rating distribution" table={{ columns: ['Rating', 'Reviews'], rows: dist.map((d) => [d.rating, d.count]) }}>
            {dist.some((d) => d.count) ? <HBarChart data={dist} labelKey="rating" valueKey="count" name="Reviews" color={SERIES[0]} /> : <NoData />}
          </ChartCard>
        </div>
      )}
      {edit !== null && <ReviewModal review={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

function ReviewModal({ review, onClose }: { review?: PerformanceReview; onClose: () => void }) {
  const { data } = useGetEmployeesQuery({ status: 'active', per_page: 200 });
  const [save, st] = useSaveReviewMutation();
  const [f, setF] = useState<Record<string, string>>({ employee_id: String(review?.employee_id ?? ''), period: review?.period ?? `${new Date().getFullYear()}-H${new Date().getMonth() < 6 ? 1 : 2}`, rating: String(review?.rating ?? ''), goals: review?.goals ?? '', strengths: review?.strengths ?? '', improvements: review?.improvements ?? '', status: review?.status ?? 'draft' });
  const set = (k: string) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    runWithToast(() => save({ id: review?.id, data: { employee_id: Number(f.employee_id), period: f.period, rating: f.rating ? Number(f.rating) : null, goals: f.goals || null, strengths: f.strengths || null, improvements: f.improvements || null, status: f.status as PerformanceReview['status'] } }).unwrap(), 'Review saved', onClose);
  };
  return (
    <Modal open onClose={onClose} title={review ? 'Review' : 'New review'} width="max-w-lg">
      <form onSubmit={submit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Employee"><Select required disabled={!!review} value={f.employee_id} onChange={set('employee_id')}><option value="">Select…</option>{data?.data.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</Select></Field>
          <Field label="Period"><Input required value={f.period} onChange={set('period')} placeholder="2026-H1" /></Field>
          <Field label="Rating (0–5)"><Input type="number" min="0" max="5" step="0.5" value={f.rating} onChange={set('rating')} /></Field>
          <Field label="Status"><Select value={f.status} onChange={set('status')}><option value="draft">Draft</option><option value="submitted">Submitted</option><option value="acknowledged">Acknowledged</option></Select></Field>
        </div>
        <Field label="Goals"><Textarea rows={2} value={f.goals} onChange={set('goals')} /></Field>
        <Field label="Strengths"><Textarea rows={2} value={f.strengths} onChange={set('strengths')} /></Field>
        <Field label="Areas to improve"><Textarea rows={2} value={f.improvements} onChange={set('improvements')} /></Field>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={st.isLoading}>Save</Button></div>
      </form>
    </Modal>
  );
}
