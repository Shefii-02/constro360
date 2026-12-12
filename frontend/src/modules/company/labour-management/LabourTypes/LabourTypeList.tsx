import  {
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  useGetLabourTypesQuery,
  useDeleteLabourTypeMutation,
  useRestoreLabourTypeMutation,
  type LabourType,
  type LabourTypeStatus,
} from './labourTypeApi';

import {
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Button,
  EmptyState,
} from '../../shared/components/ui';

import { Drawer } from '../../shared/components/ui/drawer';

import ConfirmDialog from '../ConfirmDialog';

import LabourTypeForm from './LabourTypeForm';
import LabourTypeView from './LabourTypeView';

export default function LabourTypeList() {

  const [search, setSearch] =
    useState('');

  const [debouncedSearch, setDebouncedSearch] =
    useState('');

  const [category, setCategory] =
    useState('');

  const [status, setStatus] =
    useState<LabourTypeStatus | ''>('');

  const [page, setPage] =
    useState(1);

  const [selectedType, setSelectedType] =
    useState<LabourType | null>(null);

  const [editingType, setEditingType] =
    useState<LabourType | null>(null);

  const [drawerMode, setDrawerMode] =
    useState<'create' | 'view' | 'edit' | null>(
      null
    );

  const [pendingDelete, setPendingDelete] =
    useState<LabourType | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  const filters = useMemo(
    () => ({
      search:
        debouncedSearch || undefined,
      category:
        category || undefined,
      status:
        status || undefined,
      page,
    }),
    [
      debouncedSearch,
      category,
      status,
      page,
    ]
  );

  const {
    data,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetLabourTypesQuery(filters);

  const [
    deleteLabourType,
    { isLoading: isDeleting },
  ] = useDeleteLabourTypeMutation();

  const [
    restoreLabourType,
    {
      isLoading: isRestoring,
      originalArgs: restoringId,
    },
  ] = useRestoreLabourTypeMutation();

  function handleCreate() {
    setSelectedType(null);
    setEditingType(null);
    setDrawerMode('create');
  }

  function handleView(type: LabourType) {
    setSelectedType(type);
    setEditingType(null);
    setDrawerMode('view');
  }

  function handleEdit(type: LabourType) {
    setEditingType(type);
    setSelectedType(null);
    setDrawerMode('edit');
  }

  function handleDrawerClose() {
    setDrawerMode(null);
    setSelectedType(null);
    setEditingType(null);
  }

  async function handleDelete() {
    if (!pendingDelete) {
      return;
    }

    try {
      await deleteLabourType(
        pendingDelete.id
      ).unwrap();

      setPendingDelete(null);
    } catch {
      // toast
    }
  }

  async function handleRestore(
    id: number
  ) {
    try {
      await restoreLabourType(id).unwrap();
    } catch {
      // toast
    }
  }

  return (
    <div className="p-6 lg:p-8 space-y-6">

      {/* HEADER */}

      <div className="flex items-center justify-between">

        <div>
          <h1 className="text-xl font-semibold text-[--ink]">
            Labour Types
          </h1>

          <p className="mt-1 text-sm text-[--steel]">
            Manage labour types used for rate cards,
            BOQ and estimation.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={handleCreate}
        >
          Add Labour Type
        </Button>

      </div>

      {/* FILTERS */}

      <div className="flex flex-wrap gap-3">

        <input
          value={search}
          onChange={(e) =>
            setSearch(e.target.value)
          }
          placeholder="Search code or name..."
          className="w-64 rounded-md border border-[--line] px-3 py-2 text-sm"
        />

        <input
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          placeholder="Category"
          className="w-48 rounded-md border border-[--line] px-3 py-2 text-sm"
        />

        <select
          value={status}
          onChange={(e) => {
            setStatus(
              e.target.value as
                | LabourTypeStatus
                | ''
            );
            setPage(1);
          }}
          className="rounded-md border border-[--line] px-3 py-2 text-sm"
        >
          <option value="">
            All Status
          </option>

          <option value="active">
            Active
          </option>

          <option value="inactive">
            Inactive
          </option>
        </select>

      </div>

      {/* TABLE */}

      {!isLoading &&
        !isError &&
        data?.data.length === 0 && (
          <EmptyState
            title="No labour types"
          />
        )}

      {(isLoading || isError || !!data?.data.length) && (

        <div className="overflow-hidden rounded-xl border border-[--line] bg-white">

          <Table>

            <Thead>

              <Tr className="border-b border-[--line] bg-[--paper]">

                <Th className="px-4 py-3 text-left">
                  #
                </Th>

                <Th className="px-4 py-3 text-left">
                  Code
                </Th>

                <Th className="px-4 py-3 text-left">
                  Labour Type
                </Th>

                <Th className="px-4 py-3 text-left">
                  Category
                </Th>

                <Th className="px-4 py-3 text-left">
                  Unit
                </Th>

                <Th className="px-4 py-3 text-left">
                  Status
                </Th>

                <Th className="px-4 py-3 text-right">
                  Actions
                </Th>

              </Tr>

            </Thead>

            <Tbody>

              {isLoading && (
                <Tr>
                  <Td
                    colSpan={7}
                    className="px-4 py-8 text-center text-sm text-[--steel]"
                  >
                    Loading labour types...
                  </Td>
                </Tr>
              )}

              {isError && (
                <Tr>
                  <Td
                    colSpan={7}
                    className="px-4 py-8 text-center text-sm text-[--rust]"
                  >
                    Failed to load labour types.

                    <button
                      onClick={() => refetch()}
                      className="ml-2 underline"
                    >
                      Retry
                    </button>
                  </Td>
                </Tr>
              )}

              {data?.data.map(
                (type, index) => (

                  <Tr
                    key={type.id}
                    className="border-b border-[--line] last:border-0 hover:bg-[--paper]/50"
                  >

                    <Td className="px-4 py-3 text-sm text-[--steel]">
                      {(data.meta.current_page - 1) *
                        data.meta.per_page +
                        index +
                        1}
                    </Td>

                    <Td className="px-4 py-3 text-sm font-medium text-[--ink]">
                      {type.code}
                    </Td>

                    <Td className="px-4 py-3 text-sm text-[--ink]">
                      {type.name}
                    </Td>

                    <Td className="px-4 py-3 text-sm text-[--steel]">
                      {type.category ?? '—'}
                    </Td>

                    <Td className="px-4 py-3 text-sm text-[--steel]">
                      {type.unit}
                    </Td>

                    <Td className="px-4 py-3">

                      <span
                        className={`rounded-full px-2 py-1 text-xs font-medium ${
                          type.status === 'active'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {type.status}
                      </span>

                    </Td>

                    <Td className="px-4 py-3">

                      <div className="flex justify-end gap-3">

                        {type.deleted_at ? (

                          <button
                            onClick={() =>
                              handleRestore(
                                type.id
                              )
                            }
                            disabled={
                              isRestoring &&
                              restoringId === type.id
                            }
                            className="text-sm text-emerald-600 hover:underline"
                          >
                            {isRestoring &&
                            restoringId === type.id
                              ? 'Restoring...'
                              : 'Restore'}
                          </button>

                        ) : (

                          <>
                            <button
                              onClick={() =>
                                handleView(type)
                              }
                              className="text-sm text-[--steel] hover:text-[--ink]"
                            >
                              View
                            </button>

                            <button
                              onClick={() =>
                                handleEdit(type)
                              }
                              className="text-sm text-[--navy] hover:underline"
                            >
                              Edit
                            </button>

                            <button
                              onClick={() =>
                                setPendingDelete(type)
                              }
                              className="text-sm text-[--rust] hover:underline"
                            >
                              Delete
                            </button>
                          </>

                        )}

                      </div>

                    </Td>

                  </Tr>

                )
              )}

            </Tbody>

          </Table>

        </div>
      )}

      {/* PAGINATION */}

      {data && data.meta.last_page > 1 && (

        <div className="flex items-center justify-between text-sm text-[--steel]">

          <span>
            Page {data.meta.current_page} of{' '}
            {data.meta.last_page}
            {' · '}
            {data.meta.total} labour types

            {isFetching &&
              ' · refreshing...'}
          </span>

          <div className="flex gap-2">

            <button
              onClick={() =>
                setPage((p) =>
                  Math.max(1, p - 1)
                )
              }
              disabled={
                data.meta.current_page <= 1
              }
              className="rounded-md border border-[--line] px-3 py-1 disabled:opacity-40"
            >
              Previous
            </button>

            <button
              onClick={() =>
                setPage((p) =>
                  Math.min(
                    data.meta.last_page,
                    p + 1
                  )
                )
              }
              disabled={
                data.meta.current_page >=
                data.meta.last_page
              }
              className="rounded-md border border-[--line] px-3 py-1 disabled:opacity-40"
            >
              Next
            </button>

          </div>

        </div>
      )}

      {/* DRAWER */}

      <Drawer
        open={drawerMode !== null}
        onClose={handleDrawerClose}
        title={
          drawerMode === 'create'
            ? 'Add Labour Type'
            : drawerMode === 'edit'
              ? 'Edit Labour Type'
              : 'Labour Type'
        }
        description={
          drawerMode === 'create'
            ? 'Create a new labour type.'
            : drawerMode === 'edit'
              ? 'Update labour type details.'
              : 'View labour type details.'
        }
      >

        {drawerMode === 'create' && (
          <LabourTypeForm
            onSaved={handleDrawerClose}
            onCancel={handleDrawerClose}
          />
        )}

        {drawerMode === 'edit' &&
          editingType && (
            <LabourTypeForm
              labourType={editingType}
              onSaved={handleDrawerClose}
              onCancel={handleDrawerClose}
            />
          )}

        {drawerMode === 'view' &&
          selectedType && (
            <LabourTypeView
              labourType={selectedType}
              onEdit={() =>
                handleEdit(selectedType)
              }
              onClose={handleDrawerClose}
            />
          )}

      </Drawer>

      {/* DELETE */}

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete labour type"
        message={
          <>
            Delete{' '}
            <span className="font-medium text-slate-900">
              {pendingDelete?.name}
            </span>
            ?
            <br />
            <span className="text-xs text-slate-500">
              This moves the labour type to
              trash and it can be restored later.
            </span>
          </>
        }
        confirmLabel="Delete"
        isBusy={isDeleting}
        onConfirm={handleDelete}
        onCancel={() =>
          setPendingDelete(null)
        }
      />

    </div>
  );
}