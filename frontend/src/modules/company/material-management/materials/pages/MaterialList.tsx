import { useEffect, useMemo, useState } from 'react';
import {
  useGetMaterialsQuery,
  useDeleteMaterialMutation,
  useRestoreMaterialMutation,
  type Material,
} from '../api/materialMasterApi';
import { useGetMaterialCategoriesQuery } from '../../categories/api/materialCategoryApi';
import ConfirmDialog from '../../../shared/components/ConfirmDialog';
import { Drawer } from '../../../shared/components/ui/drawer';
import MaterialForm from './MaterialForm';
import { Table, Tbody, Td, Th, Thead, Tr } from '../../../shared/components/ui';

export default function MaterialList() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [page, setPage] = useState(1);
  const [pendingDelete, setPendingDelete] = useState<Material | null>(null);
  const [isAddingMaterial, setIsAddingMaterial] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<Material | null>(null);
  const [viewingMaterial, setViewingMaterial] = useState<Material | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const { data: categoryPage } = useGetMaterialCategoriesQuery({ page: 1 });
  const categoryNameById = useMemo(() => {
    const map = new Map<number, string>();
    categoryPage?.data.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [categoryPage]);

  const filters = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      category_id: categoryId || undefined,
      page,
    }),
    [debouncedSearch, categoryId, page]
  );

  const { data, isLoading, isFetching, isError, error, refetch } = useGetMaterialsQuery(filters);

  const [deleteMaterial, { isLoading: isDeleting }] = useDeleteMaterialMutation();
  const [restoreMaterial, { isLoading: isRestoring, originalArgs: restoringId }] =
    useRestoreMaterialMutation();

  const handleDeleteConfirm = async () => {
    if (!pendingDelete) return;
    try {
      await deleteMaterial(pendingDelete.id).unwrap();
      setPendingDelete(null);
    } catch {
      // surface via app toast system
    }
  };

  const handleRestore = async (id: number) => {
    try {
      await restoreMaterial(id).unwrap();
    } catch {
      // surface via app toast system
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Materials</h1>
          <p className="mt-1 text-sm text-slate-500">All materials across every category.</p>
        </div>
        <button
          onClick={() => setIsAddingMaterial(true)}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          + Add material
        </button>
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="Search code or name…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-64 rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        />
        <select
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value ? Number(e.target.value) : '');
            setPage(1);
          }}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        >
          <option value="">All categories</option>
          {categoryPage?.data.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200">
        <Table >
          <Thead>
            <Tr>
              <Th className="px-4 py-3 text-left font-medium text-slate-600">Code</Th>
              <Th className="px-4 py-3 text-left font-medium text-slate-600">Name</Th>
              <Th className="px-4 py-3 text-left font-medium text-slate-600">Category</Th>
              <Th className="px-4 py-3 text-left font-medium text-slate-600">Unit</Th>
              <Th className="px-4 py-3 text-left font-medium text-slate-600">Reorder level</Th>
              <Th className="px-4 py-3 text-right font-medium text-slate-600">Actions</Th>
            </Tr>
          </Thead>
          <Tbody>
            {isLoading && (
              <Tr>
                <Td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Loading…
                </Td>
              </Tr>
            )}

            {isError && (
              <Tr>
                <Td colSpan={6} className="px-4 py-8 text-center text-red-600">
                  Failed to load materials{' '}
                  {'status' in (error as any) ? `(${(error as any).status})` : ''}.{' '}
                  <button onClick={() => refetch()} className="underline">
                    Retry
                  </button>
                </Td>
              </Tr>
            )}

            {!isLoading && !isError && data?.data.length === 0 && (
              <Tr>
                <Td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No materials found.
                </Td>
              </Tr>
            )}

            {data?.data.map((m) => (
              <Tr key={m.id} className="hover:bg-slate-50" >
                <Td className="px-4 py-3 font-medium text-slate-900">{m.code}</Td>
                <Td className="px-4 py-3 text-slate-700">{m.name}</Td>
                <Td className="px-4 py-3 text-slate-500">
                  {m.category?.name ?? m.category_name ?? categoryNameById.get(m.category_id) ?? '—'}
                </Td>
                <Td className="px-4 py-3 text-slate-500">{m.unit}</Td>
                <Td className="px-4 py-3 text-slate-500">{m.reorder_level}</Td>
                <Td className="px-4 py-3" >
                  <div className="flex justify-end gap-3 text-sm">
                    {m.deleted_at ? (
                      <button
                        onClick={() => handleRestore(m.id)}
                        disabled={isRestoring && restoringId === m.id}
                        className="text-emerald-600 hover:underline disabled:opacity-50"
                      >
                        {isRestoring && restoringId === m.id ? 'Restoring…' : 'Restore'}
                      </button>
                    ) : (
                      <>
                        <button
                          onClick={() => setViewingMaterial(m)}
                          className="text-slate-600 hover:underline"
                        >
                          View
                        </button>
                        <button
                          onClick={() => setEditingMaterial(m)}
                          className="text-blue-600 hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => setPendingDelete(m)}
                          className="text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      </div>

      {data && data.meta.last_page > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
          <span>
            Page {data.meta.current_page} of {data.meta.last_page} · {data.meta.total} materials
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


<Drawer
        open={isAddingMaterial}
        onClose={() => setIsAddingMaterial(false)}
        title="Add material"
        description="Create a new material."
      >
        <MaterialForm
          onSaved={() => setIsAddingMaterial(false)}
          onCancel={() => setIsAddingMaterial(false)}
        />
      </Drawer>

      <Drawer
        open={!!editingMaterial}
        onClose={() => setEditingMaterial(null)}
        title="Edit material"
        description="Update material details."
      >
        {editingMaterial && (
          <MaterialForm
            materialId={editingMaterial.id}
            onSaved={() => setEditingMaterial(null)}
            onCancel={() => setEditingMaterial(null)}
          />
        )}
      </Drawer>

      <Drawer
        open={!!viewingMaterial}
        onClose={() => setViewingMaterial(null)}
        title={viewingMaterial?.name}
        description={`Code: ${viewingMaterial?.code}`}
      >
        {viewingMaterial && (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-600">Code</label>
              <p className="mt-1 text-slate-900">{viewingMaterial.code}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600">Name</label>
              <p className="mt-1 text-slate-900">{viewingMaterial.name}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600">Category</label>
              <p className="mt-1 text-slate-900">
                {categoryNameById.get(viewingMaterial.category_id) ?? `#${viewingMaterial.category_id}`}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600">Unit</label>
              <p className="mt-1 text-slate-900">{viewingMaterial.unit}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600">Reorder Level</label>
              <p className="mt-1 text-slate-900">{viewingMaterial.reorder_level}</p>
            </div>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete material"
        message={
          <>
            Delete <span className="font-medium text-slate-900">{pendingDelete?.name}</span>?
            This moves it to trash — it can be restored later.
          </>
        }
        confirmLabel="Delete"
        isBusy={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}