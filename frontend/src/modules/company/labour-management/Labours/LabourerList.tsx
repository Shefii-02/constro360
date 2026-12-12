import { useEffect, useMemo, useState } from 'react';

import {
  useGetLabourersQuery,
  useDeleteLabourerMutation,
  useRestoreLabourerMutation,
  type Labourer,
  type LabourerStatus,
} from './labourerApi';

import {
  useGetSkillCategoriesQuery,
} from '../SkillCategories/skillCategoryApi';

import ConfirmDialog from '../ConfirmDialog';
import LabourerDrawer from './LabourerDrawer';
import { Table, Tbody, Td, Th, Thead, Tr } from '../../shared/components/ui';

type DrawerMode =
  | { type: 'add' }
  | { type: 'view'; id: number }
  | { type: 'edit'; id: number }
  | null;

export default function LabourerList() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [skillCategoryId, setSkillCategoryId] =
    useState<number | ''>('');

  const [status, setStatus] =
    useState<LabourerStatus | ''>('');

  const [page, setPage] = useState(1);

  const [pendingDelete, setPendingDelete] =
    useState<Labourer | null>(null);

  // ---------------------------------------------------------
  // Drawer state
  // ---------------------------------------------------------

  const [drawerMode, setDrawerMode] =
    useState<DrawerMode>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  const { data: skillPage } =
    useGetSkillCategoriesQuery({
      page: 1,
    });

  const skillNameById = useMemo(() => {
    const map = new Map<number, string>();

    skillPage?.data.forEach((skill) => {
      map.set(skill.id, skill.name);
    });

    return map;
  }, [skillPage]);

  const filters = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      skill_category_id:
        skillCategoryId || undefined,
      status: status || undefined,
      page,
    }),
    [
      debouncedSearch,
      skillCategoryId,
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
  } = useGetLabourersQuery(filters);

  const [
    deleteLabourer,
    { isLoading: isDeleting },
  ] = useDeleteLabourerMutation();

  const [
    restoreLabourer,
    {
      isLoading: isRestoring,
      originalArgs: restoringId,
    },
  ] = useRestoreLabourerMutation();

  // ---------------------------------------------------------
  // Delete
  // ---------------------------------------------------------

  const handleDelete = async () => {
    if (!pendingDelete) return;

    try {
      await deleteLabourer(
        pendingDelete.id
      ).unwrap();

      setPendingDelete(null);
    } catch {
      // toast
    }
  };

  // ---------------------------------------------------------
  // Restore
  // ---------------------------------------------------------

  const handleRestore = async (id: number) => {
    try {
      await restoreLabourer(id).unwrap();
    } catch {
      // toast
    }
  };

  // ---------------------------------------------------------
  // Drawer actions
  // ---------------------------------------------------------

  const openAddDrawer = () => {
    setDrawerMode({
      type: 'add',
    });
  };

  const openViewDrawer = (id: number) => {
    setDrawerMode({
      type: 'view',
      id,
    });
  };

  const openEditDrawer = (id: number) => {
    setDrawerMode({
      type: 'edit',
      id,
    });
  };

  const closeDrawer = () => {
    setDrawerMode(null);
  };

  const handleSaved = () => {
    setDrawerMode(null);

    // RTK Query invalidates LIST automatically,
    // so normally no manual refetch is required.
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">

      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Labourers
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage labourers and their skills.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddDrawer}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          + Add labourer
        </button>
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap gap-3">

        <input
          type="text"
          placeholder="Search name or phone..."
          value={search}
          onChange={(e) =>
            setSearch(e.target.value)
          }
          className="w-64 rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
        />

        <select
          value={skillCategoryId}
          onChange={(e) => {
            setSkillCategoryId(
              e.target.value
                ? Number(e.target.value)
                : ''
            );

            setPage(1);
          }}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">
            All primary skills
          </option>

          {skillPage?.data.map((skill) => (
            <option
              key={skill.id}
              value={skill.id}
            >
              {skill.name}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => {
            setStatus(
              e.target.value as
                | LabourerStatus
                | ''
            );

            setPage(1);
          }}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm"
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
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <Table>

          <Thead >
            <Tr>
              <Th>Name</Th>
              <Th>Phone</Th>
              <Th>Primary skill</Th>
              <Th>Other skills</Th>
              <Th>Status</Th>
              <Th className="text-right">
                Actions
              </Th>
            </Tr>
          </Thead>

          <Tbody>

            {isLoading && (
              <Tr>
                <Td
                  colSpan={6}
                  className="px-4 py-10 text-center text-slate-500"
                >
                  Loading...
                </Td>
              </Tr>
            )}

            {isError && (
              <Tr>
                <Td
                  colSpan={6}
                  className="px-4 py-10 text-center text-red-600"
                >
                  Failed to load labourers.

                  <button
                    onClick={() => refetch()}
                    className="ml-2 underline"
                  >
                    Retry
                  </button>
                </Td>
              </Tr>
            )}

            {!isLoading &&
              !isError &&
              data?.data.length === 0 && (
                <Tr>
                  <Td
                    colSpan={6}
                    className="px-4 py-10 text-center text-slate-500"
                  >
                    No labourers found.
                  </Td>
                </Tr>
              )}

            {data?.data.map((labourer) => (
              <LabourerRow
                key={labourer.id}
                labourer={labourer}
                primarySkillName={
                  skillNameById.get(
                    labourer.skill_category_id
                  )
                }
                onView={() =>
                  openViewDrawer(
                    labourer.id
                  )
                }
                onEdit={() =>
                  openEditDrawer(
                    labourer.id
                  )
                }
                onDelete={() =>
                  setPendingDelete(
                    labourer
                  )
                }
                onRestore={handleRestore}
                restoringId={restoringId}
                isRestoring={isRestoring}
              />
            ))}
          </Tbody>
        </Table>
      </div>

      {/* Pagination */}
      {data &&
        data.meta.last_page > 1 && (
          <div className="mt-4 flex items-center justify-between">

            <span className="text-sm text-slate-500">
              Page {data.meta.current_page}{' '}
              of {data.meta.last_page}
              {' · '}
              {data.meta.total} labourers

              {isFetching &&
                ' · refreshing...'}
            </span>

            <div className="flex gap-2">

              <button
                disabled={
                  data.meta.current_page <= 1
                }
                onClick={() =>
                  setPage((p) =>
                    Math.max(1, p - 1)
                  )
                }
                className="rounded-md border px-3 py-1 text-sm disabled:opacity-40"
              >
                Previous
              </button>

              <button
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
                className="rounded-md border px-3 py-1 text-sm disabled:opacity-40"
              >
                Next
              </button>

            </div>
          </div>
        )}

      {/* Delete confirmation */}
      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete labourer"
        message={
          <>
            Delete{' '}
            <strong>
              {pendingDelete?.name}
            </strong>
            ? This moves the labourer
            to trash.
          </>
        }
        confirmLabel="Delete"
        isBusy={isDeleting}
        onConfirm={handleDelete}
        onCancel={() =>
          setPendingDelete(null)
        }
      />

      {/* Labourer Drawer */}
      <LabourerDrawer
        mode={drawerMode}
        onClose={closeDrawer}
        onSaved={handleSaved}
        onEdit={openEditDrawer}
      />

    </div>
  );
}

function LabourerRow({
  labourer,
  primarySkillName,
  onView,
  onEdit,
  onDelete,
  onRestore,
  restoringId,
  isRestoring,
}: {
  labourer: Labourer;
  primarySkillName?: string;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onRestore: (id: number) => void;
  restoringId?: number;
  isRestoring: boolean;
}) {
  /**
   * Important:
   *
   * `skills` contains primary + secondary skills.
   *
   * We don't want to show the primary skill again
   * under "Other skills".
   */
  const otherSkills =
    labourer.skills?.filter(
      (skill) =>
        skill.id !==
        labourer.skill_category_id
    ) ?? [];

  return (
    <tr className="hover:bg-slate-50">

      <Td>
        <span className="font-medium text-slate-900">
          {labourer.name}
        </span>
      </Td>

      <Td>
        {labourer.phone}
      </Td>

      {/* Primary */}
      <Td>
        <span className="rounded-full bg-slate-900 px-2.5 py-1 text-xs font-medium text-white">
          {primarySkillName ??
            labourer.primary_skill?.name ??
            `#${labourer.skill_category_id}`}
        </span>
      </Td>

      {/* Other / secondary skills */}
      <Td>
        <div className="flex flex-wrap gap-1.5">

          {otherSkills.map((skill) => (
            <span
              key={skill.id}
              className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600"
            >
              {skill.name}
            </span>
          ))}

          {otherSkills.length === 0 && (
            <span className="text-slate-400">
              —
            </span>
          )}

        </div>
      </Td>

      {/* Status */}
      <Td>
        <span
          className={`rounded-full px-2 py-1 text-xs font-medium ${
            labourer.status === 'active'
              ? 'bg-green-100 text-green-700'
              : 'bg-slate-100 text-slate-600'
          }`}
        >
          {labourer.status}
        </span>
      </Td>

      {/* Actions */}
      <Td className="text-right">

        <div className="flex justify-end gap-3">

          {labourer.deleted_at ? (
            <button
              type="button"
              onClick={() =>
                onRestore(
                  labourer.id
                )
              }
              disabled={
                isRestoring &&
                restoringId ===
                  labourer.id
              }
              className="text-emerald-600 hover:underline disabled:opacity-50"
            >
              {isRestoring &&
              restoringId ===
                labourer.id
                ? 'Restoring...'
                : 'Restore'}
            </button>
          ) : (
            <>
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
                onClick={onDelete}
                className="text-red-600 hover:underline"
              >
                Delete
              </button>
            </>
          )}

        </div>

      </Td>
    </tr>
  );
}


