import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  useGetEquipmentRatesQuery,
  useDeleteEquipmentRateMutation,
  type EquipmentRate,
  type EquipmentRateStatus,
} from './equipmentRateApi';
import { useGetEquipmentListQuery } from '../Equipments/equipmentApi';
import ConfirmDialog from '../ConfirmDialog';

export default function EquipmentRateList() {
  const [equipmentId, setEquipmentId] = useState<number | ''>('');
  const [status, setStatus] = useState<EquipmentRateStatus | ''>('');
  const [page, setPage] = useState(1);
  const [pendingDelete, setPendingDelete] = useState<EquipmentRate | null>(null);

  const { data: equipmentPage } = useGetEquipmentListQuery({ page: 1 });
  const equipmentNameById = useMemo(() => {
    const map = new Map<number, string>();
    equipmentPage?.data.forEach((e) => map.set(e.id, `${e.code} — ${e.name}`));
    return map;
  }, [equipmentPage]);

  const filters = useMemo(
    () => ({
      equipment_id: equipmentId || undefined,
      status: status || undefined,
      page,
    }),
    [equipmentId, status, page]
  );

  const { data, isLoading, isFetching, isError, error, refetch } = useGetEquipmentRatesQuery(filters);
  const [deleteRate, { isLoading: isDeleting }] = useDeleteEquipmentRateMutation();

  const handleDeleteConfirm = async () => {
    if (!pendingDelete) return;
    try {
      await deleteRate(pendingDelete.id).unwrap();
      setPendingDelete(null);
    } catch {
      // surface via app toast system
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Equipment rates</h1>
          <p className="mt-1 text-sm text-slate-500">
            Rate history per equipment item. Deleting a rate here is permanent.
          </p>
        </div>
        <Link
          to="/equipment/equipment-rates/new"
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          + Add rate
        </Link>
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <select
          value={equipmentId}
          onChange={(e) => {
            setEquipmentId(e.target.value ? Number(e.target.value) : '');
            setPage(1);
          }}
          className="w-64 rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        >
          <option value="">All equipment</option>
          {equipmentPage?.data.map((e) => (
            <option key={e.id} value={e.id}>
              {e.code} — {e.name}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as EquipmentRateStatus | '');
            setPage(1);
          }}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="scheduled">Scheduled (starts later)</option>
          <option value="superseded">Superseded</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Equipment</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Rate</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Effective from</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Effective to</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Source</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Status</th>
              <th className="px-4 py-3 text-right font-medium text-slate-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {isLoading && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  Loading…
                </td>
              </tr>
            )}

            {isError && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-red-600">
                  Failed to load rates{' '}
                  {'status' in (error as any) ? `(${(error as any).status})` : ''}.{' '}
                  <button onClick={() => refetch()} className="underline">
                    Retry
                  </button>
                </td>
              </tr>
            )}

            {!isLoading && !isError && data?.data.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  No rates found.
                </td>
              </tr>
            )}

            {data?.data.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-900">
                  {equipmentNameById.get(r.equipment_id) ?? `#${r.equipment_id}`}
                </td>
                <td className="px-4 py-3 text-slate-700">{Number(r.rate).toFixed(2)}</td>
                <td className="px-4 py-3 text-slate-500">
                  {new Date(r.effective_from).toLocaleDateString()}
                </td>
                <td className="px-4 py-3 text-slate-500">
                  {r.effective_to ? new Date(r.effective_to).toLocaleDateString() : '—'}
                </td>
                <td className="px-4 py-3 text-slate-500 capitalize">{r.source}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      r.status === 'active'
                        ? 'bg-green-100 text-green-700'
                        : r.status === 'scheduled'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {r.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-3 text-sm">
                    <Link to={`/equipment/equipment-rates/${r.id}/edit`} className="text-blue-600 hover:underline">
                      Edit
                    </Link>
                    <button onClick={() => setPendingDelete(r)} className="text-red-600 hover:underline">
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data && data.meta.last_page > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
          <span>
            Page {data.meta.current_page} of {data.meta.last_page} · {data.meta.total} rates
            {isFetching && ' · refreshing…'}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={data.meta.current_page <= 1}
              className="rounded-md border border-slate-300 px-3 py-1 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              onClick={() => setPage((p) => Math.min(data.meta.last_page, p + 1))}
              disabled={data.meta.current_page >= data.meta.last_page}
              className="rounded-md border border-slate-300 px-3 py-1 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete rate"
        message={
          <>
            Permanently delete this rate for{' '}
            <span className="font-medium text-slate-900">
              {pendingDelete && (equipmentNameById.get(pendingDelete.equipment_id) ?? `#${pendingDelete.equipment_id}`)}
            </span>
            ? This table has no trash — it cannot be undone.
          </>
        }
        confirmLabel="Delete permanently"
        isBusy={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
