import React, { useEffect, useState } from 'react';

import {
  useGetVendorCategoriesQuery,
  useCreateVendorCategoryMutation,
  useUpdateVendorCategoryMutation,
  useDeleteVendorCategoryMutation,
  useRestoreVendorCategoryMutation,
  type VendorCategory,
} from './vendorCategoryApi';

import ConfirmDialog from '../ConfirmDialog';

interface VendorCategoryDrawerProps {
  open: boolean;
  onClose: () => void;
}

type DrawerMode = 'list' | 'form';

export default function VendorCategoryDrawer({
  open,
  onClose,
}: VendorCategoryDrawerProps) {
  const [mode, setMode] = useState<DrawerMode>('list');

  const [editingCategory, setEditingCategory] =
    useState<VendorCategory | null>(null);

  const [name, setName] = useState('');
  const [formError, setFormError] = useState('');

  const [pendingDelete, setPendingDelete] =
    useState<VendorCategory | null>(null);

  const {
    data,
    isLoading,
    isError,
    refetch,
  } = useGetVendorCategoriesQuery({
    page: 1,
  });

  const [createCategory, { isLoading: isCreating, error: createError }] =
    useCreateVendorCategoryMutation();

  const [updateCategory, { isLoading: isUpdating, error: updateError }] =
    useUpdateVendorCategoryMutation();

  const [deleteCategory, { isLoading: isDeleting }] =
    useDeleteVendorCategoryMutation();

  const [
    restoreCategory,
    {
      isLoading: isRestoring,
      originalArgs: restoringId,
    },
  ] = useRestoreVendorCategoryMutation();

  const isSaving = isCreating || isUpdating;
  const submitError = createError || updateError;

  useEffect(() => {
    if (!open) {
      setMode('list');
      setEditingCategory(null);
      setName('');
      setFormError('');
      setPendingDelete(null);
    }
  }, [open]);

  const openAddForm = () => {
    setEditingCategory(null);
    setName('');
    setFormError('');
    setMode('form');
  };

  const openEditForm = (category: VendorCategory) => {
    setEditingCategory(category);
    setName(category.name);
    setFormError('');
    setMode('form');
  };

  const closeForm = () => {
    setMode('list');
    setEditingCategory(null);
    setName('');
    setFormError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedName = name.trim();

    if (!trimmedName) {
      setFormError('Name is required.');
      return;
    }

    setFormError('');

    try {
      if (editingCategory) {
        await updateCategory({
          id: editingCategory.id,
          payload: {
            name: trimmedName,
          },
        }).unwrap();
      } else {
        await createCategory({
          name: trimmedName,
        }).unwrap();
      }

      closeForm();
    } catch {
      // API error displayed below
    }
  };

  const handleDeleteConfirm = async () => {
    if (!pendingDelete) return;

    try {
      await deleteCategory(pendingDelete.id).unwrap();
      setPendingDelete(null);
    } catch {
      // Use global toast system here if available
    }
  };

  const handleRestore = async (id: number) => {
    try {
      await restoreCategory(id).unwrap();
    } catch {
      // Use global toast system here if available
    }
  };

  if (!open) {
    return null;
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/40"
        onClick={onClose}
      />

      {/* Drawer */}
      <aside
        className="
          fixed
          inset-y-0
          right-0
          z-50
          flex
          w-full
          max-w-lg
          flex-col
          bg-white
          shadow-2xl
        "
        role="dialog"
        aria-modal="true"
        aria-labelledby="vendor-category-drawer-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2
              id="vendor-category-drawer-title"
              className="text-lg font-semibold text-slate-900"
            >
              {mode === 'list'
                ? 'Vendor categories'
                : editingCategory
                ? 'Edit vendor category'
                : 'Add vendor category'}
            </h2>

            <p className="mt-0.5 text-xs text-slate-500">
              {mode === 'list'
                ? 'Manage vendor classification categories.'
                : editingCategory
                ? 'Update this vendor category.'
                : 'Create a new vendor category.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="
              rounded-md
              p-2
              text-slate-400
              hover:bg-slate-100
              hover:text-slate-700
            "
            aria-label="Close"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {mode === 'list' ? (
            <CategoryListContent
              data={data?.data ?? []}
              isLoading={isLoading}
              isError={isError}
              onRetry={refetch}
              onAdd={openAddForm}
              onEdit={openEditForm}
              onDelete={setPendingDelete}
              onRestore={handleRestore}
              isRestoring={isRestoring}
              restoringId={restoringId}
            />
          ) : (
            <div className="p-5">
              <form onSubmit={handleSubmit}>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">
                    Name
                  </span>

                  <input
                    type="text"
                    autoFocus
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);

                      if (formError) {
                        setFormError('');
                      }
                    }}
                    placeholder="e.g. Cement supplier"
                    className={`
                      w-full
                      rounded-md
                      border
                      px-3
                      py-2.5
                      text-sm
                      outline-none
                      ${
                        formError
                          ? 'border-red-400 focus:border-red-500'
                          : 'border-slate-300 focus:border-slate-500'
                      }
                    `}
                  />

                  {formError && (
                    <span className="mt-1 block text-xs text-red-600">
                      {formError}
                    </span>
                  )}
                </label>

                {submitError && (
                  <div className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
                    Couldn&apos;t save the vendor category. Please try again.
                  </div>
                )}

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={closeForm}
                    disabled={isSaving}
                    className="
                      rounded-md
                      border
                      border-slate-300
                      px-4
                      py-2
                      text-sm
                      font-medium
                      text-slate-700
                      hover:bg-slate-50
                      disabled:opacity-50
                    "
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isSaving}
                    className="
                      rounded-md
                      bg-slate-900
                      px-4
                      py-2
                      text-sm
                      font-medium
                      text-white
                      hover:bg-slate-700
                      disabled:opacity-50
                    "
                  >
                    {isSaving
                      ? 'Saving…'
                      : editingCategory
                      ? 'Save changes'
                      : 'Add category'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </aside>

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete vendor category"
        message={
          <>
            Delete{' '}
            <span className="font-medium text-slate-900">
              {pendingDelete?.name}
            </span>
            ? Vendors using this category should be reassigned first.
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

/* -------------------------------------------------------------------------- */
/* Category list inside drawer                                                */
/* -------------------------------------------------------------------------- */

interface CategoryListContentProps {
  data: VendorCategory[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onAdd: () => void;
  onEdit: (category: VendorCategory) => void;
  onDelete: (category: VendorCategory) => void;
  onRestore: (id: number) => void;
  isRestoring: boolean;
  restoringId?: number;
}

function CategoryListContent({
  data,
  isLoading,
  isError,
  onRetry,
  onAdd,
  onEdit,
  onDelete,
  onRestore,
  isRestoring,
  restoringId,
}: CategoryListContentProps) {
  return (
    <div className="p-5">
      {/* Add button */}
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-slate-500">
          {data.length} categor{data.length === 1 ? 'y' : 'ies'}
        </p>

        <button
          type="button"
          onClick={onAdd}
          className="
            rounded-md
            bg-slate-900
            px-3
            py-2
            text-sm
            font-medium
            text-white
            hover:bg-slate-700
          "
        >
          + Add category
        </button>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="rounded-lg border border-slate-200 px-4 py-10 text-center text-sm text-slate-500">
          Loading categories…
        </div>
      )}

      {/* Error */}
      {isError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-6 text-center">
          <p className="text-sm text-red-600">
            Failed to load categories.
          </p>

          <button
            type="button"
            onClick={onRetry}
            className="mt-2 text-sm text-red-700 underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Empty */}
      {!isLoading && !isError && data.length === 0 && (
        <div className="rounded-lg border border-dashed border-slate-300 px-4 py-10 text-center">
          <p className="text-sm text-slate-500">
            No vendor categories yet.
          </p>

          <button
            type="button"
            onClick={onAdd}
            className="mt-3 text-sm font-medium text-slate-900 underline"
          >
            Add your first category
          </button>
        </div>
      )}

      {/* List */}
      {!isLoading && !isError && data.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-slate-200">
          <div className="divide-y divide-slate-100">
            {data.map((category) => (
              <div
                key={category.id}
                className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {category.name}
                  </p>

                  {category.deleted_at && (
                    <span className="mt-0.5 inline-block text-xs text-red-500">
                      Deleted
                    </span>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-3 text-sm">
                  {category.deleted_at ? (
                    <button
                      type="button"
                      onClick={() => onRestore(category.id)}
                      disabled={
                        isRestoring && restoringId === category.id
                      }
                      className="
                        text-emerald-600
                        hover:underline
                        disabled:opacity-50
                      "
                    >
                      {isRestoring && restoringId === category.id
                        ? 'Restoring…'
                        : 'Restore'}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onEdit(category)}
                        className="text-blue-600 hover:underline"
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => onDelete(category)}
                        className="text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}