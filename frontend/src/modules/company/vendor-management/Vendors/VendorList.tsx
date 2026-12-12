import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import {
  useGetVendorsQuery,
  useDeleteVendorMutation,
  useRestoreVendorMutation,
  type Vendor,
  type VendorStatus,
} from './vendorApi';

import { useGetVendorCategoriesQuery } from '../Categories/vendorCategoryApi';

import VendorCategoryDrawer from '../Categories/VendorCategoryDrawer';
import ConfirmDialog from '../ConfirmDialog';

export default function VendorList() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [categoryId, setCategoryId] = useState<number | ''>('');

  const [status, setStatus] = useState<VendorStatus | ''>('');

  const [page, setPage] = useState(1);

  const [pendingDelete, setPendingDelete] =
    useState<Vendor | null>(null);

  const [categoryDrawerOpen, setCategoryDrawerOpen] =
    useState(false);

  /* ---------------------------------------------------------------------- */
  /* Search debounce                                                        */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  /* ---------------------------------------------------------------------- */
  /* Categories                                                             */
  /* ---------------------------------------------------------------------- */

  const { data: categoryPage } =
    useGetVendorCategoriesQuery({
      page: 1,
    });

  const categoryNameById = useMemo(() => {
    const map = new Map<number, string>();

    categoryPage?.data.forEach((category) => {
      map.set(category.id, category.name);
    });

    return map;
  }, [categoryPage]);

  /* ---------------------------------------------------------------------- */
  /* Vendor filters                                                         */
  /* ---------------------------------------------------------------------- */

  const filters = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      category_id: categoryId || undefined,
      status: status || undefined,
      page,
    }),
    [
      debouncedSearch,
      categoryId,
      status,
      page,
    ]
  );

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetVendorsQuery(filters);

  /* ---------------------------------------------------------------------- */
  /* Delete / Restore                                                       */
  /* ---------------------------------------------------------------------- */

  const [
    deleteVendor,
    { isLoading: isDeleting },
  ] = useDeleteVendorMutation();

  const [
    restoreVendor,
    {
      isLoading: isRestoring,
      originalArgs: restoringId,
    },
  ] = useRestoreVendorMutation();

  const handleDeleteConfirm = async () => {
    if (!pendingDelete) return;

    try {
      await deleteVendor(pendingDelete.id).unwrap();

      setPendingDelete(null);
    } catch {
      // Use global toast system here if available
    }
  };

  const handleRestore = async (id: number) => {
    try {
      await restoreVendor(id).unwrap();
    } catch {
      // Use global toast system here if available
    }
  };

  /* ---------------------------------------------------------------------- */
  /* Status badge                                                           */
  /* ---------------------------------------------------------------------- */

  const statusBadge = (s: VendorStatus) => {
    if (s === 'active') {
      return 'bg-green-100 text-green-700';
    }

    if (s === 'blacklisted') {
      return 'bg-red-100 text-red-700';
    }

    return 'bg-slate-100 text-slate-600';
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">

      {/* ------------------------------------------------------------------ */}
      {/* Header                                                             */}
      {/* ------------------------------------------------------------------ */}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">

        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Vendors
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Vendor master list.
          </p>
        </div>

        <div className="flex items-center gap-3">

          {/* Vendor Categories Drawer */}
          <button
            type="button"
            onClick={() => setCategoryDrawerOpen(true)}
            className="
              rounded-md
              border
              border-slate-300
              bg-white
              px-4
              py-2
              text-sm
              font-medium
              text-slate-700
              hover:bg-slate-50
            "
          >
            Vendor categories
          </button>

          {/* Add Vendor */}
          <Link
            to="/vendors/vendors/new"
            className="
              rounded-md
              bg-slate-900
              px-4
              py-2
              text-sm
              font-medium
              text-white
              hover:bg-slate-700
            "
          >
            + Add vendor
          </Link>

        </div>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* Filters                                                            */}
      {/* ------------------------------------------------------------------ */}

      <div className="mb-4 flex flex-wrap gap-3">

        <input
          type="text"
          placeholder="Search code, name, GSTIN…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="
            w-64
            rounded-md
            border
            border-slate-300
            px-3
            py-2
            text-sm
            focus:border-slate-500
            focus:outline-none
          "
        />

        <select
          value={categoryId}
          onChange={(e) => {
            setCategoryId(
              e.target.value
                ? Number(e.target.value)
                : ''
            );

            setPage(1);
          }}
          className="
            rounded-md
            border
            border-slate-300
            px-3
            py-2
            text-sm
            focus:border-slate-500
            focus:outline-none
          "
        >
          <option value="">
            All categories
          </option>

          {categoryPage?.data.map((category) => (
            <option
              key={category.id}
              value={category.id}
            >
              {category.name}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => {
            setStatus(
              e.target.value as VendorStatus | ''
            );

            setPage(1);
          }}
          className="
            rounded-md
            border
            border-slate-300
            px-3
            py-2
            text-sm
            focus:border-slate-500
            focus:outline-none
          "
        >
          <option value="">
            All statuses
          </option>

          <option value="active">
            Active
          </option>

          <option value="inactive">
            Inactive
          </option>

          <option value="blacklisted">
            Blacklisted
          </option>
        </select>

      </div>

      {/* ------------------------------------------------------------------ */}
      {/* Vendor Table                                                       */}
      {/* ------------------------------------------------------------------ */}

      <div className="overflow-hidden rounded-lg border border-slate-200">

        <table className="min-w-full divide-y divide-slate-200 text-sm">

          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-slate-600">
                Code
              </th>

              <th className="px-4 py-3 text-left font-medium text-slate-600">
                Name
              </th>

              <th className="px-4 py-3 text-left font-medium text-slate-600">
                Category
              </th>

              <th className="px-4 py-3 text-left font-medium text-slate-600">
                Contact
              </th>

              <th className="px-4 py-3 text-left font-medium text-slate-600">
                Phone
              </th>

              <th className="px-4 py-3 text-left font-medium text-slate-600">
                Status
              </th>

              <th className="px-4 py-3 text-right font-medium text-slate-600">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 bg-white">

            {/* Loading */}
            {isLoading && (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-8 text-center text-slate-500"
                >
                  Loading…
                </td>
              </tr>
            )}

            {/* Error */}
            {isError && (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-8 text-center text-red-600"
                >
                  Failed to load vendors{' '}
                  {'status' in (error as any)
                    ? `(${(error as any).status})`
                    : ''}{' '}
                  .

                  <button
                    onClick={() => refetch()}
                    className="ml-1 underline"
                  >
                    Retry
                  </button>
                </td>
              </tr>
            )}

            {/* Empty */}
            {!isLoading &&
              !isError &&
              data?.data.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    No vendors found.
                  </td>
                </tr>
              )}

            {/* Data */}
            {data?.data.map((vendor) => (
              <tr
                key={vendor.id}
                className="hover:bg-slate-50"
              >

                <td className="px-4 py-3 font-medium text-slate-900">
                  {vendor.code}
                </td>

                <td className="px-4 py-3 text-slate-700">
                  {vendor.name}
                </td>

                <td className="px-4 py-3 text-slate-500">
                  {categoryNameById.get(
                    vendor.category_id
                  ) ?? `#${vendor.category_id}`}
                </td>

                <td className="px-4 py-3 text-slate-500">
                  {vendor.contact_person ?? '—'}
                </td>

                <td className="px-4 py-3 text-slate-500">
                  {vendor.phone ?? '—'}
                </td>

                <td className="px-4 py-3">

                  <span
                    className={`
                      rounded-full
                      px-2
                      py-0.5
                      text-xs
                      font-medium
                      ${statusBadge(vendor.status)}
                    `}
                  >
                    {vendor.status}
                  </span>

                </td>

                <td className="px-4 py-3">

                  <div className="flex justify-end gap-3 text-sm">

                    {vendor.deleted_at ? (
                      <button
                        onClick={() =>
                          handleRestore(vendor.id)
                        }
                        disabled={
                          isRestoring &&
                          restoringId === vendor.id
                        }
                        className="
                          text-emerald-600
                          hover:underline
                          disabled:opacity-50
                        "
                      >
                        {isRestoring &&
                        restoringId === vendor.id
                          ? 'Restoring…'
                          : 'Restore'}
                      </button>
                    ) : (
                      <>
                        <Link
                          to={`/vendors/vendors/${vendor.id}`}
                          className="text-slate-600 hover:underline"
                        >
                          View
                        </Link>

                        <Link
                          to={`/vendors/vendors/${vendor.id}/edit`}
                          className="text-blue-600 hover:underline"
                        >
                          Edit
                        </Link>

                        <button
                          onClick={() =>
                            setPendingDelete(vendor)
                          }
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

      {/* ------------------------------------------------------------------ */}
      {/* Pagination                                                         */}
      {/* ------------------------------------------------------------------ */}

      {data && data.meta.last_page > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-slate-600">

          <span>
            Page {data.meta.current_page} of{' '}
            {data.meta.last_page} · {data.meta.total}{' '}
            vendors

            {isFetching && ' · refreshing…'}
          </span>

          <div className="flex gap-2">

            <button
              onClick={() =>
                setPage((p) => Math.max(1, p - 1))
              }
              disabled={
                data.meta.current_page <= 1
              }
              className="
                rounded-md
                border
                border-slate-300
                px-3
                py-1
                disabled:opacity-40
              "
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
              className="
                rounded-md
                border
                border-slate-300
                px-3
                py-1
                disabled:opacity-40
              "
            >
              Next
            </button>

          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* Delete Confirmation                                                */}
      {/* ------------------------------------------------------------------ */}

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete vendor"
        message={
          <>
            Delete{' '}
            <span className="font-medium text-slate-900">
              {pendingDelete?.name}
            </span>
            ? This moves it to trash — it can be restored later.
          </>
        }
        confirmLabel="Delete"
        isBusy={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setPendingDelete(null)}
      />

      {/* ------------------------------------------------------------------ */}
      {/* Vendor Categories Drawer                                           */}
      {/* ------------------------------------------------------------------ */}

      <VendorCategoryDrawer
        open={categoryDrawerOpen}
        onClose={() => setCategoryDrawerOpen(false)}
      />

    </div>
  );
}