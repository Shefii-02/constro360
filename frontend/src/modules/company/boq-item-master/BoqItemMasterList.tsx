import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  useGetBoqItemMastersQuery,
  useDeleteBoqItemMasterMutation,
  useRestoreBoqItemMasterMutation,
  type BoqItemMaster,
  type BoqItemMasterStatus,
} from './boqItemMasterApi';
import DeleteConfirmDialog from './DeleteConfirmDialog';

export default function BoqItemMasterList() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState<BoqItemMasterStatus | ''>('');
  const [page, setPage] = useState(1);
  const [showDeleted, setShowDeleted] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<BoqItemMaster | null>(null);

  // Debounce search so we don't fire a request on every keystroke
  const [debouncedSearch, setDebouncedSearch] = useState('');
  React.useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const filters = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      category: category || undefined,
      status: status || undefined,
      with_trashed: showDeleted || undefined,
      page,
    }),
    [debouncedSearch, category, status, page, showDeleted]
  );

  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetBoqItemMastersQuery(filters);

  const [deleteItem, { isLoading: isDeleting }] = useDeleteBoqItemMasterMutation();
  const [restoreItem, { isLoading: isRestoring, originalArgs: restoringId }] =
    useRestoreBoqItemMasterMutation();

  const handleDeleteConfirm = async () => {
    if (!pendingDelete) return;
    try {
      await deleteItem(pendingDelete.id).unwrap();
      setPendingDelete(null);
    } catch {
      // Keep the dialog open; error is surfaced via toast/error UI in your app
    }
  };

  const handleRestore = async (id: number) => {
    try {
      await restoreItem(id).unwrap();
    } catch {
      // handle/report error via your app's toast system
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">BOQ Item Masters</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage the master list of bill-of-quantity items.
          </p>
        </div>
        <Link
          to="/estimation/boq-item-masters/new"
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          + Add item
        </Link>
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="Search code or name…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-64 rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        />
        <input
          type="text"
          placeholder="Category"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          className="w-48 rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as BoqItemMasterStatus | '');
            setPage(1);
          }}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" checked={showDeleted} onChange={(e) => { setShowDeleted(e.target.checked); setPage(1); }} />
          Show deleted
        </label>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Code</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Name</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Category</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Unit</th>
              <th className="px-4 py-3 text-right font-medium text-slate-600">Rate</th>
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
                <td colSpan={6} className="px-4 py-8 text-center text-red-600">
                  Failed to load items{' '}
                  {'status' in (error as any) ? `(${(error as any).status})` : ''}.{' '}
                  <button onClick={() => refetch()} className="underline">
                    Retry
                  </button>
                </td>
              </tr>
            )}

            {!isLoading && !isError && data?.data.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No items found.
                </td>
              </tr>
            )}

            {data?.data.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-900">{item.code}</td>
                <td className="px-4 py-3 text-slate-700">{item.name}</td>
                <td className="px-4 py-3 text-slate-500">{item.category ?? '—'}</td>
                <td className="px-4 py-3 text-slate-500">{item.unit}</td>
                <td className="px-4 py-3 text-right text-slate-700">{item.default_rate != null ? `₹${Number(item.default_rate).toLocaleString('en-IN')}` : '—'}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      item.status === 'active'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {item.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-3 text-sm">
                    {item.deleted_at ? (
                      <button
                        onClick={() => handleRestore(item.id)}
                        disabled={isRestoring && restoringId === item.id}
                        className="text-emerald-600 hover:underline disabled:opacity-50"
                      >
                        {isRestoring && restoringId === item.id ? 'Restoring…' : 'Restore'}
                      </button>
                    ) : (
                      <>
                        <Link
                          to={`/estimation/boq-item-masters/${item.id}`}
                          className="text-slate-600 hover:underline"
                        >
                          View
                        </Link>
                        <Link
                          to={`/estimation/boq-item-masters/${item.id}/edit`}
                          className="text-blue-600 hover:underline"
                        >
                          Edit
                        </Link>
                        <button
                          onClick={() => setPendingDelete(item)}
                          className="text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {data && data.meta.last_page > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
          <span>
            Page {data.meta.current_page} of {data.meta.last_page} · {data.meta.total} items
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

      <DeleteConfirmDialog
        open={!!pendingDelete}
        itemName={pendingDelete?.name ?? ''}
        isDeleting={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
