import {
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  useGetEquipmentListQuery,
  useDeleteEquipmentMutation,
  useRestoreEquipmentMutation,
  type Equipment,
  type EquipmentStatus,
  type EquipmentOwnershipType,
} from './equipmentApi';

import {
  useGetMaterialCategoriesQuery,
} from '../../material-management/categories/api/materialCategoryApi';

import ConfirmDialog from '../ConfirmDialog';

import EquipmentDrawer, {
  type EquipmentDrawerMode,
} from './EquipmentDrawer';
import { Table, Td, Th, Thead, Tr } from '../../shared/components/ui';

export default function EquipmentList() {
  const [search, setSearch] =
    useState('');

  const [debouncedSearch, setDebouncedSearch] =
    useState('');

  const [materialCategoryId, setMaterialCategoryId] =
    useState<number | ''>('');

  const [ownershipType, setOwnershipType] =
    useState<EquipmentOwnershipType | ''>('');

  const [status, setStatus] =
    useState<EquipmentStatus | ''>('');

  const [page, setPage] =
    useState(1);

  const [pendingDelete, setPendingDelete] =
    useState<Equipment | null>(null);

  const [drawerMode, setDrawerMode] =
    useState<EquipmentDrawerMode>(null);

  // -------------------------------------------------------------
  // Search debounce
  // -------------------------------------------------------------

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  // -------------------------------------------------------------
  // Material categories
  // Existing table
  // -------------------------------------------------------------

  const {
    data: materialCategoryPage,
  } = useGetMaterialCategoriesQuery({
    page: 1,
  });

  // -------------------------------------------------------------
  // Filters
  // -------------------------------------------------------------

  const filters = useMemo(
    () => ({
      search:
        debouncedSearch || undefined,

      material_category_id:
        materialCategoryId || undefined,

      ownership_type:
        ownershipType || undefined,

      status:
        status || undefined,

      page,
    }),
    [
      debouncedSearch,
      materialCategoryId,
      ownershipType,
      status,
      page,
    ]
  );

  // -------------------------------------------------------------
  // Equipment
  // -------------------------------------------------------------

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetEquipmentListQuery(filters);

  // -------------------------------------------------------------
  // Delete
  // -------------------------------------------------------------

  const [
    deleteEquipment,
    {
      isLoading: isDeleting,
    },
  ] =
    useDeleteEquipmentMutation();

  // -------------------------------------------------------------
  // Restore
  // -------------------------------------------------------------

  const [
    restoreEquipment,
    {
      isLoading: isRestoring,
      originalArgs: restoringId,
    },
  ] =
    useRestoreEquipmentMutation();

  // -------------------------------------------------------------
  // Delete confirm
  // -------------------------------------------------------------

  const handleDelete = async () => {
    if (!pendingDelete) {
      return;
    }

    try {
      await deleteEquipment(
        pendingDelete.id
      ).unwrap();

      setPendingDelete(null);
    } catch {
      // toast
    }
  };

  // -------------------------------------------------------------
  // Restore
  // -------------------------------------------------------------

  const handleRestore = async (
    id: number
  ) => {
    try {
      await restoreEquipment(id).unwrap();
    } catch {
      // toast
    }
  };

  // -------------------------------------------------------------
  // Drawer
  // -------------------------------------------------------------

  const openAdd = () => {
    setDrawerMode({
      type: 'add',
    });
  };

  const openView = (
    id: number
  ) => {
    setDrawerMode({
      type: 'view',
      id,
    });
  };

  const openEdit = (
    id: number
  ) => {
    setDrawerMode({
      type: 'edit',
      id,
    });
  };

  const openRates = (
    id: number
  ) => {
    setDrawerMode({
      type: 'rates',
      id,
    });
  };

  const openStatus = (
    id: number
  ) => {
    setDrawerMode({
      type: 'status',
      id,
    });
  };

  const closeDrawer = () => {
    setDrawerMode(null);
  };

  return (
    <>
      <div className="mx-auto max-w-7xl px-4 py-8">

        {/* ===================================================== */}
        {/* HEADER */}
        {/* ===================================================== */}

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">

          <div>
            <h1 className="text-2xl font-semibold text-slate-900">
              Equipment
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Manage machinery and equipment used
              in construction projects.
            </p>
          </div>

          <button
            type="button"
            onClick={openAdd}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
          >
            + Add equipment
          </button>

        </div>

        {/* ===================================================== */}
        {/* FILTERS */}
        {/* ===================================================== */}

        <div className="mb-4 flex flex-wrap gap-3">

          {/* Search */}

          <input
            type="text"
            placeholder="Search code or name..."
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
            className="w-64 rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
          />

          {/* Category */}

          <select
            value={materialCategoryId}
            onChange={(e) => {
              setMaterialCategoryId(
                e.target.value
                  ? Number(e.target.value)
                  : ''
              );

              setPage(1);
            }}
            className="min-w-56 rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
          >

            <option value="">
              All categories
            </option>

            {materialCategoryPage?.data.map(
              (category) => (
                <option
                  key={category.id}
                  value={category.id}
                >
                  {category.code
                    ? `${category.code} - ${category.name}`
                    : category.name}
                </option>
              )
            )}

          </select>

          {/* Ownership */}

          <select
            value={ownershipType}
            onChange={(e) => {
              setOwnershipType(
                e.target.value as
                | EquipmentOwnershipType
                | ''
              );

              setPage(1);
            }}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
          >

            <option value="">
              All ownership
            </option>

            <option value="owned">
              Owned
            </option>

            <option value="rented">
              Rented
            </option>

            <option value="leased">
              Leased
            </option>

          </select>

          {/* Status */}

          <select
            value={status}
            onChange={(e) => {
              setStatus(
                e.target.value as
                | EquipmentStatus
                | ''
              );

              setPage(1);
            }}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
          >

            <option value="">
              All statuses
            </option>

            <option value="available">
              Available
            </option>

            <option value="in_use">
              In Use
            </option>

            <option value="maintenance">
              Maintenance
            </option>

            <option value="retired">
              Retired
            </option>

          </select>

        </div>

        {/* ===================================================== */}
        {/* TABLE */}
        {/* ===================================================== */}

        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">

          <Table>

            <Thead>

              <Tr>

                <Th>Code</Th>

                <Th>Name</Th>

                <Th>Category</Th>

                <Th>Unit</Th>

                <Th>Ownership</Th>

                <Th>Rate</Th>

                <Th>Status</Th>

                <Th className="text-right">
                  Actions
                </Th>

              </Tr>

            </Thead>

            <tbody className="divide-y divide-slate-100">

              {/* Loading */}

              {isLoading && (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-10 text-center text-slate-500"
                  >
                    Loading equipment...
                  </td>
                </tr>
              )}

              {/* Error */}

              {isError && (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-10 text-center text-red-600"
                  >
                    Failed to load equipment.

                    <button
                      type="button"
                      onClick={() => refetch()}
                      className="ml-2 underline"
                    >
                      Retry
                    </button>

                    {'status' in (error as object)
                      ? ` (${(error as any).status})`
                      : ''}
                  </td>
                </tr>
              )}

              {/* Empty */}

              {!isLoading &&
                !isError &&
                data?.data.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-10 text-center text-slate-500"
                    >
                      No equipment found.
                    </td>
                  </tr>
                )}

              {/* Rows */}

              {data?.data.map(
                (equipment) => (
                  <EquipmentRow
                    key={equipment.id}
                    equipment={equipment}
                    onView={() =>
                      openView(equipment.id)
                    }
                    onEdit={() =>
                      openEdit(equipment.id)
                    }
                    onRates={() =>
                      openRates(equipment.id)
                    }
                    onStatus={() =>
                      openStatus(equipment.id)
                    }
                    onDelete={() =>
                      setPendingDelete(
                        equipment
                      )
                    }
                    onRestore={
                      handleRestore
                    }
                    restoringId={
                      restoringId
                    }
                    isRestoring={
                      isRestoring
                    }
                  />
                )
              )}

            </tbody>

          </Table>

        </div>

        {/* ===================================================== */}
        {/* PAGINATION */}
        {/* ===================================================== */}

        {data &&
          data.meta.last_page > 1 && (
            <div className="mt-4 flex items-center justify-between">

              <span className="text-sm text-slate-500">

                Page{' '}
                {data.meta.current_page}
                {' '}of{' '}
                {data.meta.last_page}

                {' · '}

                {data.meta.total} equipment

                {isFetching &&
                  ' · refreshing...'}

              </span>

              <div className="flex gap-2">

                <button
                  type="button"
                  disabled={
                    data.meta.current_page <= 1
                  }
                  onClick={() =>
                    setPage((p) =>
                      Math.max(1, p - 1)
                    )
                  }
                  className="rounded-md border border-slate-300 px-3 py-1 text-sm disabled:opacity-40"
                >
                  Previous
                </button>

                <button
                  type="button"
                  disabled={
                    data.meta.current_page >=
                    data.meta.last_page
                  }
                  onClick={() =>
                    setPage((p) =>
                      Math.min(
                        data.meta.last_page,
                        p + 1
                      )
                    )
                  }
                  className="rounded-md border border-slate-300 px-3 py-1 text-sm disabled:opacity-40"
                >
                  Next
                </button>

              </div>

            </div>
          )}

        {/* ===================================================== */}
        {/* DELETE */}
        {/* ===================================================== */}

        <ConfirmDialog
          open={!!pendingDelete}
          title="Delete equipment"
          message={
            <>
              Delete{' '}
              <strong>
                {pendingDelete?.name}
              </strong>
              ?

              <br />

              <span className="text-sm text-slate-500">
                This moves the equipment to
                trash and it can be restored
                later.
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

      {/* ======================================================= */}
      {/* DRAWER */}
      {/* ======================================================= */}

      <EquipmentDrawer
        mode={drawerMode}
        onClose={closeDrawer}
        onSaved={closeDrawer}
        onEdit={openEdit}
      />
    </>
  );
}



/* ============================================================= */
/* EQUIPMENT ROW */
/* ============================================================= */

function EquipmentRow({
  equipment,
  onView,
  onEdit,
  onRates,
  onStatus,
  onDelete,
  onRestore,
  restoringId,
  isRestoring,
}: {
  equipment: Equipment;

  onView: () => void;

  onEdit: () => void;

  onRates: () => void;

  onStatus: () => void;

  onDelete: () => void;

  onRestore: (
    id: number
  ) => void;

  restoringId?: number;

  isRestoring: boolean;
}) {
  const activeRate = equipment.activeRate;
  //   equipment.rates?.find(
  //     (rate) =>
  //       rate.status === 'active'
  //   );

  console.log(activeRate);
  return (
    <Tr>

      {/* Code */}

      <Td>
        <span className="font-medium text-slate-900">
          {equipment.code}
        </span>
      </Td>

      {/* Name */}

      <Td>
        {equipment.name}
      </Td>

      {/* Category */}

      <Td>
        {equipment.category ?? '—'}
      </Td>

      {/* Unit */}

      <Td>
        {equipment.unit}
      </Td>

      {/* Ownership */}

      <Td>
        <span className="capitalize">
          {equipment.ownership_type}
        </span>
      </Td>

      {/* Rate */}
      <Td>
        {activeRate ? (
          <div>
            <div className="font-medium text-slate-900">
              ₹
              {Number(
                activeRate.rate
              ).toLocaleString(
                'en-IN',
                {
                  minimumFractionDigits: 2,
                }
              )}
            </div>

            <div className="text-xs text-slate-400">
              from{' '}
              {new Date(
                activeRate.effective_from
              ).toLocaleDateString(
                'en-IN'
              )}
            </div>
          </div>
        ) : (
          <span className="text-slate-400">
            No rate
          </span>
        )}
      </Td>

      {/* Status */}

      <Td>

        <StatusBadge
          status={equipment.status}
        />

      </Td>

      {/* Actions */}

      <Td className="text-right">

        {equipment.deleted_at ? (

          <button
            type="button"
            onClick={() =>
              onRestore(
                equipment.id
              )
            }
            disabled={
              isRestoring &&
              restoringId ===
              equipment.id
            }
            className="text-emerald-600 hover:underline disabled:opacity-50"
          >
            {isRestoring &&
              restoringId ===
              equipment.id
              ? 'Restoring...'
              : 'Restore'}
          </button>

        ) : (

          <div className="flex justify-end gap-3">

            <button
              type="button"
              onClick={onView}
              className="text-slate-600 hover:underline"
            >
              View
            </button>

            <button
              type="button"
              onClick={onEdit}
              className="text-blue-600 hover:underline"
            >
              Edit
            </button>

            <button
              type="button"
              onClick={onRates}
              className="text-violet-600 hover:underline"
            >
              Rates
            </button>

            <button
              type="button"
              onClick={onStatus}
              className="text-amber-600 hover:underline"
            >
              Status
            </button>

            <button
              type="button"
              onClick={onDelete}
              className="text-red-600 hover:underline"
            >
              Delete
            </button>

          </div>

        )}

      </Td>

    </Tr>
  );
}

/* ============================================================= */
/* STATUS BADGE */
/* ============================================================= */

function StatusBadge({
  status,
}: {
  status: EquipmentStatus;
}) {
  const classes: Record<
    EquipmentStatus,
    string
  > = {
    available:
      'bg-emerald-100 text-emerald-700',

    in_use:
      'bg-blue-100 text-blue-700',

    maintenance:
      'bg-amber-100 text-amber-700',

    retired:
      'bg-slate-200 text-slate-700',
  };

  const labels: Record<
    EquipmentStatus,
    string
  > = {
    available: 'Available',
    in_use: 'In Use',
    maintenance: 'Maintenance',
    retired: 'Retired',
  };

  return (
    <span
      className={`rounded-full px-2 py-1 text-xs font-medium ${classes[status]}`}
    >
      {labels[status]}
    </span>
  );
}