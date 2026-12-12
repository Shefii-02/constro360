import React, { useState } from 'react';
import {
  useGetMaterialsQuery,
  useDeleteMaterialMutation,
  useRestoreMaterialMutation,
  type Material,
} from '../api/materialMasterApi';
import type { MaterialCategory } from '../../categories/api/materialCategoryApi';
import MaterialForm from '../pages/MaterialForm';
import ConfirmDialog from '../../../shared/components/ConfirmDialog';

interface MaterialDrawerProps {
  category: MaterialCategory | null;
  onClose: () => void;
}

type DrawerMode = { view: 'list' } | { view: 'add' } | { view: 'edit'; material: Material };

export default function MaterialDrawer({ category, onClose }: MaterialDrawerProps) {
  const [mode, setMode] = useState<DrawerMode>({ view: 'list' });
  const [search, setSearch] = useState('');
  const [pendingDelete, setPendingDelete] = useState<Material | null>(null);

  const open = !!category;

  const { data, isLoading, isError, refetch } = useGetMaterialsQuery(
    category ? { category_id: category.id, search: search || undefined } : undefined,
    { skip: !category }
  );

  const [deleteMaterial, { isLoading: isDeleting }] = useDeleteMaterialMutation();
  const [restoreMaterial, { isLoading: isRestoring, originalArgs: restoringId }] =
    useRestoreMaterialMutation();

  // Reset to list view whenever a different category is opened
  React.useEffect(() => {
    setMode({ view: 'list' });
    setSearch('');
  }, [category?.id]);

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
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-black/30 transition-opacity ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <aside
        className={`fixed right-0 top-0 z-50 h-full w-full max-w-md transform bg-white shadow-2xl transition-transform ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Materials in category"
      >
        {category && (
          <div className="flex h-full flex-col">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Category
                </p>
                <h2 className="text-lg font-semibold text-slate-900">{category.name}</h2>
              </div>
              <button
                onClick={onClose}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {mode.view === 'list' && (
                <>
                  <div className="mb-4 flex items-center gap-2">
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search materials…"
                      className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
                    />
                    <button
                      onClick={() => setMode({ view: 'add' })}
                      className="whitespace-nowrap rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-700"
                    >
                      + Add material
                    </button>
                  </div>

                  {isLoading && <p className="py-8 text-center text-sm text-slate-500">Loading…</p>}

                  {isError && (
                    <p className="py-8 text-center text-sm text-red-600">
                      Failed to load materials.{' '}
                      <button onClick={() => refetch()} className="underline">
                        Retry
                      </button>
                    </p>
                  )}

                  {!isLoading && !isError && data?.data.length === 0 && (
                    <p className="py-8 text-center text-sm text-slate-500">
                      No materials in this category yet.
                    </p>
                  )}

                  <ul className="divide-y divide-slate-100">
                    {data?.data.map((m) => (
                      <li key={m.id} className="flex items-center justify-between py-3">
                        <div>
                          <p className="text-sm font-medium text-slate-900">{m.name}</p>
                          <p className="text-xs text-slate-500">
                            {m.code} · {m.unit} · reorder at {m.reorder_level}
                          </p>
                        </div>
                        <div className="flex gap-3 text-sm">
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
                                onClick={() => setMode({ view: 'edit', material: m })}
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
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {mode.view === 'add' && (
                <MaterialForm
                  presetCategoryId={category.id}
                  onSaved={() => setMode({ view: 'list' })}
                  onCancel={() => setMode({ view: 'list' })}
                />
              )}

              {mode.view === 'edit' && (
                <MaterialForm
                  materialId={mode.material.id}
                  presetCategoryId={category.id}
                  onSaved={() => setMode({ view: 'list' })}
                  onCancel={() => setMode({ view: 'list' })}
                />
              )}
            </div>
          </div>
        )}
      </aside>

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
    </>
  );
}
