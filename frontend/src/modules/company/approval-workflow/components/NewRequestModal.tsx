import { useState, type FormEvent } from 'react';
import { useGetApprovalMetaQuery, useGetCandidatesQuery, useResolveWorkflowQuery, useSubmitApprovalMutation } from '../api/approvalApi';
import type { RefType } from '../types/approval.types';
import { Button, EmptyState, Field, Select, Textarea } from '../../shared/components/ui';
import { Modal } from '../../shared/components/ui/modal';
import { formatMoney } from '../../shared/utils/format';
import { runWithToast } from '../../finance/components/shared';

export function NewRequestModal({ onClose }: { onClose: () => void }) {
  const { data: meta } = useGetApprovalMetaQuery();
  const [type, setType] = useState<RefType>('expense');
  const [refId, setRefId] = useState('');
  const [reason, setReason] = useState('');
  const cands = useGetCandidatesQuery(type);
  const chosen = cands.data?.data.find((c) => String(c.id) === refId);
  const resolved = useResolveWorkflowQuery({ type, amount: chosen?.amount ?? null }, { skip: !refId });
  const [submit, st] = useSubmitApprovalMutation();

  const go = (e: FormEvent) => { e.preventDefault(); runWithToast(() => submit({ reference_type: type, reference_id: Number(refId), reason: reason || undefined }).unwrap(), 'Sent for approval', onClose); };

  return (
    <Modal open onClose={onClose} title="Send for approval" width="max-w-lg">
      <form onSubmit={go} className="space-y-3">
        <Field label="What needs approval?">
          <Select value={type} onChange={(e) => { setType(e.target.value as RefType); setRefId(''); }}>{meta?.data.types.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</Select>
        </Field>
        <Field label="Record">
          {cands.isLoading ? <p className="text-sm text-[--steel]">Loading…</p> : !cands.data?.data.length ? <EmptyState title="Nothing eligible" hint="Records already under approval, or already decided, are not listed." /> : (
            <Select required value={refId} onChange={(e) => setRefId(e.target.value)}>
              <option value="">Select…</option>{cands.data.data.map((c) => <option key={c.id} value={c.id}>{c.title}{c.amount ? ` · ${formatMoney(c.amount)}` : ''}{c.project ? ` · ${c.project}` : ''}</option>)}
            </Select>
          )}
        </Field>
        {refId && (
          <div className="bg-[--paper] rounded-lg p-3 text-[13px]">
            {resolved.data?.data ? (<>
              <div className="font-medium mb-1">Workflow: {resolved.data.data.name}</div>
              <ol className="space-y-0.5">{resolved.data.data.levels.map((l) => <li key={l.sequence}>{l.sequence}. {l.name ?? 'Level'} — <b>{l.approver}</b> <span className="text-[--steel]">({l.sla_hours} h{l.escalates_to ? `, then ${l.escalates_to}` : ''})</span></li>)}</ol>
            </>) : <span className="text-[--rust]">No workflow matches this request. Ask an admin to configure one.</span>}
          </div>
        )}
        <Field label="Note for approvers"><Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is this needed?" /></Field>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={!refId || st.isLoading || !resolved.data?.data}>Submit</Button></div>
      </form>
    </Modal>
  );
}
