import { useState } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '../../../../store';
import { useGetApprovalDashboardQuery, useGetApprovalInboxQuery } from '../api/approvalApi';
import { RequestDrawer } from '../components/RequestDrawer';
import { NewRequestModal } from '../components/NewRequestModal';
import { WorkflowsTab } from '../components/WorkflowsTab';
import { DelegationsTab } from '../components/DelegationsTab';
import { Badge, Button, EmptyState, ErrorState, Input, LoadingState, NotAvailableState, PageHeader, Select, StatusBadge, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import { ChartCard, HBarChart, KpiTile, NoData, SERIES } from '../../shared/components/charts/charts';
import { formatMoney } from '../../shared/utils/format';
import { useUserRoles } from '../../hr/hooks/useUserRoles';
import type { ApprovalRow } from '../types/approval.types';

type Tab = 'waiting' | 'mine' | 'all' | 'workflows' | 'delegation';

export function ApprovalsPage() {
  const enabled = useSelector((s: RootState) => s.featureAccess.modules['APPROVAL_WORKFLOW'] === true);
  const { isHrAdmin } = useUserRoles();
  const dash = useGetApprovalDashboardQuery();
  const [tab, setTab] = useState<Tab>('waiting');
  const [openId, setOpenId] = useState<number | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  if (!enabled) return <NotAvailableState feature="Approval Workflows" />;
  const d = dash.data?.data;

  const tabs: { key: Tab; label: string; badge?: number; show: boolean }[] = [
    { key: 'waiting', label: 'Waiting for me', badge: d?.waiting_for_me, show: true },
    { key: 'mine', label: 'My requests', badge: d?.my_open_requests, show: true },
    { key: 'all', label: 'All requests', show: isHrAdmin },
    { key: 'workflows', label: 'Workflows', show: isHrAdmin },
    { key: 'delegation', label: 'Delegation', show: true },
  ];

  return (
    <div className="p-6 lg:p-8 space-y-5">
      <PageHeader title="Approvals" subtitle="Everything waiting for your decision, requests you sent, and how approvals are routed." action={<Button onClick={() => setNewOpen(true)}>+ Send for approval</Button>} />

      {d && (
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
          <KpiTile label="Waiting for me" value={d.waiting_for_me} tone={d.waiting_for_me ? 'warning' : 'good'} sub={d.waiting_overdue ? `${d.waiting_overdue} overdue` : 'none overdue'} />
          <KpiTile label="My open requests" value={d.my_open_requests} />
          <KpiTile label={isHrAdmin ? 'All open' : 'Escalated'} value={isHrAdmin ? d.all_open ?? 0 : d.escalated} tone={(isHrAdmin ? d.all_overdue ?? 0 : 0) ? 'critical' : 'neutral'} sub={isHrAdmin ? `${d.all_overdue ?? 0} overdue · ${d.escalated} escalated` : undefined} />
          <KpiTile label="Approved (30 d)" value={d.approved_30d} tone="good" />
          <KpiTile label="Rejected (30 d)" value={d.rejected_30d} />
          <KpiTile label="Avg turnaround" value={d.avg_turnaround_hours !== null ? `${d.avg_turnaround_hours} h` : '—'} sub="approved, last 90 d" />
        </div>
      )}

      <div className="flex gap-1 border-b border-[--line] overflow-x-auto">
        {tabs.filter((t) => t.show).map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} className={`px-4 py-2 text-sm whitespace-nowrap border-b-2 -mb-px ${tab === t.key ? 'border-[--navy] text-[--navy] font-medium' : 'border-transparent text-[--steel] hover:text-[--ink]'}`}>
            {t.label}{t.badge ? <span className="ml-1.5 text-[11px] font-mono bg-[--amber-bg] text-[--amber-dark] rounded-full px-1.5">{t.badge}</span> : null}
          </button>
        ))}
      </div>

      {tab === 'waiting' && <><List scope="waiting" onOpen={setOpenId} />{d && d.by_type.length > 0 && (
        <ChartCard title="Open requests by type" className="max-w-md" table={{ columns: ['Type', 'Open'], rows: d.by_type.map((x) => [x.label, x.count]) }}>
          {d.by_type.length ? <HBarChart data={d.by_type} labelKey="label" valueKey="count" name="Open" color={SERIES[1]} /> : <NoData />}
        </ChartCard>
      )}</>}
      {tab === 'mine' && <List scope="mine" onOpen={setOpenId} />}
      {tab === 'all' && isHrAdmin && <List scope="all" onOpen={setOpenId} />}
      {tab === 'workflows' && isHrAdmin && <WorkflowsTab />}
      {tab === 'delegation' && <DelegationsTab />}

      <RequestDrawer id={openId} onClose={() => setOpenId(null)} />
      {newOpen && <NewRequestModal onClose={() => setNewOpen(false)} />}
    </div>
  );
}

function List({ scope, onOpen }: { scope: 'waiting' | 'mine' | 'all'; onOpen: (id: number) => void }) {
  const [status, setStatus] = useState(scope === 'waiting' ? '' : scope === 'mine' ? '' : 'open');
  const [type, setType] = useState('');
  const [search, setSearch] = useState('');
  const { data, isLoading, isError } = useGetApprovalInboxQuery({ scope, status: status || undefined, type: type || undefined, search: search || undefined });
  const rows: ApprovalRow[] = data?.data ?? [];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <div className="w-60"><Input placeholder="Search title…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        {scope !== 'waiting' && <Select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option><option value="open">Open</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="cancelled">Cancelled</option></Select>}
        <Select value={type} onChange={(e) => setType(e.target.value)}><option value="">All types</option><option value="expense">Expense</option><option value="po">Purchase order</option><option value="pr">Requisition</option><option value="material_request">Material request</option><option value="running_bill">Contractor bill</option><option value="proposal">Proposal</option><option value="warehouse_transfer">Stock transfer</option></Select>
      </div>
      {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load approvals." /> : !rows.length ? <EmptyState title={scope === 'waiting' ? 'Nothing is waiting for you 🎉' : 'No requests'} /> : (
        <Table>
          <Thead><tr><Th>Request</Th><Th>Type</Th><Th>Amount</Th><Th>Project</Th><Th>From</Th><Th>Stage</Th><Th>Waiting</Th><Th>Status</Th><Th /></tr></Thead>
          <Tbody>{rows.map((r) => (
            <Tr key={r.id}>
              <Td><button className="font-medium text-[--navy] hover:underline text-left" onClick={() => onOpen(r.id)}>{r.title}</button></Td>
              <Td>{r.type_label}</Td><Td>{r.amount !== null ? formatMoney(r.amount) : '—'}</Td><Td>{r.project ?? '—'}</Td><Td>{r.requester}</Td>
              <Td className="text-xs">{r.status === 'approved' || r.status === 'rejected' || r.status === 'cancelled' ? '—' : `${r.level_name ?? 'Level'} (${r.current_level}/${r.levels_count})`}</Td>
              <Td className={r.overdue ? 'text-[--rust] font-medium' : ''}>{r.waiting ?? '—'}{r.escalated ? ' ⚠' : ''}</Td>
              <Td><StatusBadge status={r.status === 'escalated' ? 'pending' : r.status} />{r.overdue && <Badge tone="rust">overdue</Badge>}</Td>
              <Td><button className="text-xs text-[--navy] font-medium" onClick={() => onOpen(r.id)}>{r.can_act ? 'Review' : 'Open'}</button></Td>
            </Tr>
          ))}</Tbody>
        </Table>
      )}
    </div>
  );
}
