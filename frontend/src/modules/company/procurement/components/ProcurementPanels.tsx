import { useState } from 'react';
import {
  useApproveRequisitionMutation, useGetGrnQuery, useGetGrnsQuery, useGetMaterialRequestsQuery, useGetProcurementAnalyticsQuery,
  useGetRequisitionsQuery, useSubmitRequisitionMutation, useUpdateMaterialRequestStatusMutation, useCreateRequisitionMutation,
} from '../api/procurementApi';
import { Modal } from '../../shared/components/ui/modal';
import { Card, EmptyState, ErrorState, LoadingState, Select, StatCard, StatusBadge, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import { formatMoney, formatQty } from '../../shared/utils/format';
import { Bar, runWithToast } from '../../finance/components/shared';
import { useProcurementPermissions } from '../hooks/useProcurementPermissions';

const n = (v: unknown) => Number(v ?? 0);

export function MaterialRequestsPanel({ projectId }: { projectId?: number }) {
  const { canApprovePO } = useProcurementPermissions();
  const [status, setStatus] = useState('pending');
  const { data, isLoading, isError } = useGetMaterialRequestsQuery({ project_id: projectId, status });
  const [setMrStatus] = useUpdateMaterialRequestStatusMutation();
  const [createPr] = useCreateRequisitionMutation();

  return (
    <div className="space-y-4">
      <Select value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="pending">Pending</option>
        <option value="approved">Approved</option>
        <option value="rejected">Rejected</option>
        <option value="fulfilled">Fulfilled</option>
        <option value="">All</option>
      </Select>
      {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load material requests." /> : !data?.data.length ? (
        <EmptyState title="No material requests" hint="Requests raised from site appear here." />
      ) : (
        <Table>
          <Thead><tr><Th>#</Th><Th>Material</Th><Th>Qty</Th><Th>Required by</Th><Th>Requested by</Th><Th>Status</Th><Th /></tr></Thead>
          <Tbody>
            {data.data.map((r) => (
              <Tr key={r.id}>
                <Td>MR-{r.id}</Td>
                <Td>{r.material?.name ?? '—'}</Td>
                <Td>{formatQty(n(r.quantity))} {r.material?.unit}</Td>
                <Td>{r.required_by_date ?? '—'}</Td>
                <Td>{(r.requested_by ?? r.requestedBy)?.name ?? '—'}</Td>
                <Td><StatusBadge status={r.status} /></Td>
                <Td className="space-x-3 whitespace-nowrap">
                  {canApprovePO && r.status === 'pending' && (<>
                    <button className="text-[--green] text-xs font-medium" onClick={() => runWithToast(() => setMrStatus({ id: r.id, status: 'approved' }).unwrap(), 'Request approved')}>Approve</button>
                    <button className="text-[--rust] text-xs font-medium" onClick={() => runWithToast(() => setMrStatus({ id: r.id, status: 'rejected' }).unwrap(), 'Request rejected')}>Reject</button>
                  </>)}
                  {canApprovePO && r.status === 'approved' && (
                    <button className="text-[--navy] text-xs font-medium" onClick={() => runWithToast(() => createPr({ material_request_id: r.id }).unwrap(), 'Requisition created')}>Raise requisition</button>
                  )}
                </Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      )}
    </div>
  );
}

export function RequisitionsPanel({ projectId }: { projectId?: number }) {
  const { canApprovePO } = useProcurementPermissions();
  const [status, setStatus] = useState('');
  const { data, isLoading, isError } = useGetRequisitionsQuery({ project_id: projectId, status });
  const [submitPr] = useSubmitRequisitionMutation();
  const [approvePr] = useApproveRequisitionMutation();

  return (
    <div className="space-y-4">
      <Select value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="">All</option>
        <option value="draft">Draft</option>
        <option value="pending_approval">Pending approval</option>
        <option value="approved">Approved</option>
        <option value="rejected">Rejected</option>
      </Select>
      {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load requisitions." /> : !data?.data.length ? (
        <EmptyState title="No purchase requisitions" />
      ) : (
        <Table>
          <Thead><tr><Th>#</Th><Th>Material</Th><Th>Qty</Th><Th>Created by</Th><Th>Status</Th><Th /></tr></Thead>
          <Tbody>
            {data.data.map((r) => {
              const mr = r.material_request ?? r.materialRequest;
              return (
                <Tr key={r.id}>
                  <Td>PR-{r.id}</Td>
                  <Td>{mr?.material?.name ?? '—'}</Td>
                  <Td>{mr ? `${formatQty(n(mr.quantity))} ${mr.material?.unit ?? ''}` : '—'}</Td>
                  <Td>{(r.created_by ?? r.createdBy)?.name ?? '—'}</Td>
                  <Td><StatusBadge status={r.status} /></Td>
                  <Td className="space-x-3 whitespace-nowrap">
                    {r.status === 'draft' && <button className="text-[--navy] text-xs font-medium" onClick={() => runWithToast(() => submitPr(r.id).unwrap(), 'Submitted for approval')}>Submit</button>}
                    {canApprovePO && r.status === 'pending_approval' && <button className="text-[--green] text-xs font-medium" onClick={() => runWithToast(() => approvePr(r.id).unwrap(), 'Requisition approved')}>Approve</button>}
                  </Td>
                </Tr>
              );
            })}
          </Tbody>
        </Table>
      )}
    </div>
  );
}

function GrnDetailView({ id }: { id: number }) {
  const { data: g, isLoading, isError } = useGetGrnQuery(id);
  if (isLoading) return <LoadingState />;
  if (isError || !g) return <ErrorState message="Could not load this delivery note." />;
  return (
    <div className="space-y-3 text-sm text-[--ink]">
      <dl className="grid grid-cols-2 gap-3">
        <div><dt className="text-xs text-[--steel]">Purchase order</dt><dd>{g.po_number ?? '—'}</dd></div>
        <div><dt className="text-xs text-[--steel]">Vendor</dt><dd>{g.vendor ?? '—'}</dd></div>
        <div><dt className="text-xs text-[--steel]">Received on</dt><dd>{g.received_date?.slice(0, 10)}</dd></div>
        <div><dt className="text-xs text-[--steel]">Received by</dt><dd>{g.received_by ?? '—'}</dd></div>
      </dl>
      <Table>
        <Thead><tr><Th>Line</Th><Th>Ordered</Th><Th>Received</Th><Th>Accepted</Th><Th>Rejected</Th></tr></Thead>
        <Tbody>
          {g.items.map((i) => (
            <Tr key={i.po_item_id}>
              <Td>#{i.po_item_id}</Td>
              <Td>{i.ordered_qty != null ? formatQty(i.ordered_qty) : '—'}</Td>
              <Td>{formatQty(i.received_qty)}</Td>
              <Td>{formatQty(i.accepted_qty)}</Td>
              <Td className={i.rejected_qty > 0 ? 'text-[--rust]' : ''}>{formatQty(i.rejected_qty)}</Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
    </div>
  );
}

export function GrnPanel() {
  const { data, isLoading, isError } = useGetGrnsQuery();
  const [openId, setOpenId] = useState<number | null>(null);
  if (isLoading) return <LoadingState />;
  if (isError) return <ErrorState message="Could not load goods receipts." />;
  if (!data?.data.length) return <EmptyState title="No goods receipts yet" hint="GRNs are recorded against purchase orders." />;
  return (
    <>
    <Table>
      <Thead><tr><Th>GRN</Th><Th>Date</Th><Th>PO</Th><Th>Vendor</Th><Th>Received</Th><Th>Accepted</Th><Th>Rejected</Th><Th>Received by</Th></tr></Thead>
      <Tbody>
        {data.data.map((g) => {
          const po = g.purchase_order ?? g.purchaseOrder;
          return (
            <Tr key={g.id} className="cursor-pointer hover:bg-[--paper]" onClick={() => setOpenId(g.id)}>
              <Td>{g.grn_number}</Td>
              <Td>{g.received_date?.slice(0, 10)}</Td>
              <Td>{po?.po_number ?? '—'}</Td>
              <Td>{po?.vendor?.name ?? '—'}</Td>
              <Td>{formatQty(n(g.received_qty))}</Td>
              <Td>{formatQty(n(g.accepted_qty))}</Td>
              <Td className={n(g.rejected_qty) > 0 ? 'text-[--rust]' : ''}>{formatQty(n(g.rejected_qty))}</Td>
              <Td>{(g.received_by ?? g.receivedBy)?.name ?? '—'}</Td>
            </Tr>
          );
        })}
      </Tbody>
    </Table>
    <Modal open={openId !== null} onClose={() => setOpenId(null)} title="Delivery note" width="max-w-xl">
      {openId !== null && <GrnDetailView id={openId} />}
    </Modal>
    </>
  );
}

export function ProcurementAnalyticsPanel() {
  const { data, isLoading, isError } = useGetProcurementAnalyticsQuery();
  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState message="Could not load analytics." />;
  const a = data.data;
  const maxVendor = Math.max(1, ...a.spend_by_vendor.map((v) => n(v.spend)));
  const maxMonth = Math.max(1, ...a.monthly_spend.map((v) => n(v.spend)));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total spend" value={formatMoney(a.totals.spend)} />
        <StatCard label="Open POs" value={`${a.totals.open_orders} · ${formatMoney(a.totals.open_value)}`} tone="amber" />
        <StatCard label="Pending requests" value={a.totals.pending_requests} tone="rust" />
        <StatCard label="Requisitions awaiting" value={a.totals.pending_requisitions} tone="green" />
      </div>
      <div className="grid lg:grid-cols-2 gap-5">
        <Card>
          <h3 className="font-semibold text-sm mb-3">Spend by vendor</h3>
          {!a.spend_by_vendor.length ? <EmptyState title="No issued purchase orders" /> : (
            <div className="space-y-3">
              {a.spend_by_vendor.map((v) => (
                <div key={v.id}>
                  <div className="flex justify-between text-xs mb-1"><span>{v.name} <span className="text-[--steel]">({v.orders} POs)</span></span><span>{formatMoney(n(v.spend))}</span></div>
                  <Bar value={n(v.spend)} max={maxVendor} />
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card>
          <h3 className="font-semibold text-sm mb-3">Purchase trend (monthly)</h3>
          {!a.monthly_spend.length ? <EmptyState title="No data yet" /> : (
            <div className="space-y-3">
              {a.monthly_spend.map((m) => (
                <div key={m.month}>
                  <div className="flex justify-between text-xs mb-1"><span>{m.month} <span className="text-[--steel]">({m.orders} POs)</span></span><span>{formatMoney(n(m.spend))}</span></div>
                  <Bar value={n(m.spend)} max={maxMonth} tone="green" />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
      <div>
        <h3 className="font-semibold text-sm mb-2">Delivery performance by vendor</h3>
        {!a.delivery_performance.length ? <EmptyState title="No goods receipts yet" /> : (
          <Table>
            <Thead><tr><Th>Vendor</Th><Th>Receipts</Th><Th>Received</Th><Th>Rejected</Th><Th>Acceptance</Th><Th>Avg lead (days)</Th></tr></Thead>
            <Tbody>
              {a.delivery_performance.map((d) => (
                <Tr key={d.id}>
                  <Td>{d.name}</Td><Td>{d.receipts}</Td><Td>{formatQty(d.received_qty)}</Td><Td>{formatQty(d.rejected_qty)}</Td>
                  <Td className={d.acceptance_rate !== null && d.acceptance_rate < 90 ? 'text-[--rust]' : ''}>{d.acceptance_rate !== null ? `${d.acceptance_rate}%` : '—'}</Td>
                  <Td>{d.avg_lead_days ?? '—'}</Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        )}
      </div>
    </div>
  );
}
