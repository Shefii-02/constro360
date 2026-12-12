import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useDeleteClientMutation, useGetClientsQuery, useSetClientStatusMutation } from '../api/clientApi';
import { setClientTypeFilter, setPage, setSearch, setStatusFilter } from '../store/clientUiSlice';
import type { RootState } from '../../../../store';
import type { Client, ClientStatus, ClientType } from '../types/client.types';
import { Badge, EmptyState, ErrorState, Input, LoadingState, Select, Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';
import { formatMoney } from '../../shared/utils/format';
import { runWithToast } from '../../finance/components/shared';
import { useClientPermissions } from '../hooks/useClientPermissions';
import ConfirmModal from '../../shared/components/ConfirmModal';

const tone: Record<ClientStatus, 'green' | 'neutral' | 'rust'> = { active: 'green', inactive: 'neutral', blacklisted: 'rust' };

export function ClientList({ onEdit }: { onEdit?: (c: Client) => void }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { search, statusFilter, clientTypeFilter, page } = useSelector((s: RootState) => s.clientUi);
  const { canEditClient, canDeleteClient } = useClientPermissions();
  const [pendingDelete, setPendingDelete] = useState<Client | null>(null);

  const { data, isLoading, isError, isFetching } = useGetClientsQuery({
    search: search || undefined,
    status: statusFilter === 'all' ? undefined : statusFilter,
    type: clientTypeFilter === 'all' ? undefined : (clientTypeFilter as ClientType),
    page,
    per_page: 20,
  });
  const [setStatus] = useSetClientStatusMutation();
  const [remove, removeState] = useDeleteClientMutation();

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
        <div className="sm:max-w-xs w-full">
          <Input value={search} onChange={(e) => dispatch(setSearch(e.target.value))} placeholder="Search name, code, email, phone, GSTIN…" />
        </div>
        <Select value={statusFilter} onChange={(e) => dispatch(setStatusFilter(e.target.value as ClientStatus | 'all'))}>
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="blacklisted">Blacklisted</option>
        </Select>
        <Select value={clientTypeFilter} onChange={(e) => dispatch(setClientTypeFilter(e.target.value))}>
          <option value="all">All types</option>
          <option value="individual">Individual</option>
          <option value="corporate">Corporate</option>
        </Select>
      </div>

      {isLoading ? <LoadingState /> : isError ? <ErrorState message="Could not load clients." /> : !data?.data.length ? (
        <EmptyState title="No clients match these filters" />
      ) : (
        <Table>
          <Thead><tr><Th>Client</Th><Th>Contact</Th><Th>Type</Th><Th>Projects</Th><Th>Outstanding</Th><Th>Status</Th><Th>Created</Th><Th /></tr></Thead>
          <Tbody>
            {data.data.map((c) => (
              <Tr
                key={c.id}
                className="cursor-pointer hover:bg-[--paper]"
                onClick={(e) => {
                  // Clicking the row opens the client; clicks on buttons and links keep their own action.
                  if ((e.target as HTMLElement).closest('a,button')) return;
                  navigate(`/clients/${c.id}`);
                }}
              >
                <Td>
                  <Link to={`/clients/${c.id}`} className="font-medium text-[--navy] hover:underline">{c.name}</Link>
                  <span className="block text-xs text-[--steel]">{[c.client_code, c.company_name].filter(Boolean).join(' · ')}</span>
                </Td>
                <Td className="text-xs">{c.email ?? '—'}<span className="block text-[--steel]">{c.phone ?? c.contacts?.[0]?.phone ?? ''}</span></Td>
                <Td className="capitalize">{c.type}</Td>
                <Td>{c.projects_count ?? 0}</Td>
                <Td className={(c.outstanding ?? 0) > 0 ? 'text-[--rust] font-medium' : ''}>{formatMoney(c.outstanding ?? 0)}</Td>
                <Td><Badge tone={tone[c.status]}>{c.status}</Badge></Td>
                <Td className="text-xs">{c.created_at ? new Date(c.created_at).toLocaleDateString() : '—'}</Td>
                <Td className="space-x-3 whitespace-nowrap text-xs">
                  <Link to={`/clients/${c.id}`} className="text-[--navy] font-medium">Open</Link>
                  {canEditClient && onEdit && <button className="text-[--navy] font-medium" onClick={() => onEdit(c)}>Edit</button>}
                  {canEditClient && c.status !== 'active' && <button className="text-[--green] font-medium" onClick={() => runWithToast(() => setStatus({ id: c.id, status: 'active' }).unwrap(), 'Client activated')}>Activate</button>}
                  {canEditClient && c.status === 'active' && <button className="text-[--steel] font-medium" onClick={() => runWithToast(() => setStatus({ id: c.id, status: 'inactive' }).unwrap(), 'Client deactivated')}>Deactivate</button>}
                  {canDeleteClient && <button className="text-[--rust] font-medium" onClick={() => setPendingDelete(c)}>Delete</button>}
                </Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      )}

      {data && data.meta.last_page > 1 && (
        <div className="flex items-center justify-between text-[12.5px] text-[--steel]">
          <span>Page {data.meta.current_page} of {data.meta.last_page} · {data.meta.total} clients</span>
          <div className="flex gap-2">
            <button disabled={page <= 1 || isFetching} onClick={() => dispatch(setPage(page - 1))} className="px-3 py-1.5 rounded-md border border-[--line] disabled:opacity-40 hover:bg-[--paper]">Previous</button>
            <button disabled={page >= data.meta.last_page || isFetching} onClick={() => dispatch(setPage(page + 1))} className="px-3 py-1.5 rounded-md border border-[--line] disabled:opacity-40 hover:bg-[--paper]">Next</button>
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!pendingDelete}
        title="Delete client?"
        message={`"${pendingDelete?.name}" will be removed. This is blocked if the client has open projects or unpaid invoices.`}
        confirmText="Delete"
        loading={removeState.isLoading}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => pendingDelete && runWithToast(() => remove(pendingDelete.id).unwrap(), 'Client deleted', () => setPendingDelete(null))}
      />
    </div>
  );
}
