import { useState } from 'react';

import {
  useGetSkillCategoriesQuery,
  useDeleteSkillCategoryMutation,
  type SkillCategory,
} from './skillCategoryApi';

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
import SkillCategoryFormModal from './SkillCategoryFormModal';

export default function SkillCategoriesTabs() {
  const {
    data,
    isLoading,
    isError,
    refetch,
  } = useGetSkillCategoriesQuery({
    page: 1,
  });

  const [selectedCategory, setSelectedCategory] =
    useState<SkillCategory | null>(null);

  const [editingCategory, setEditingCategory] =
    useState<SkillCategory | null>(null);

  const [drawerOpen, setDrawerOpen] =
    useState(false);

  const [pendingDelete, setPendingDelete] =
    useState<SkillCategory | null>(null);

  const [
    deleteCategory,
    { isLoading: isDeleting },
  ] = useDeleteSkillCategoryMutation();

  function handleCreate() {
    setEditingCategory(null);
    setDrawerOpen(true);
  }

  function handleEdit(category: SkillCategory) {
    setEditingCategory(category);
    setDrawerOpen(true);
  }

  function handleView(category: SkillCategory) {
    setSelectedCategory(category);
    setDrawerOpen(true);
  }

  function handleDrawerClose() {
    setDrawerOpen(false);
    setEditingCategory(null);
    setSelectedCategory(null);
  }

  async function handleDelete() {
    if (!pendingDelete) return;

    try {
      await deleteCategory(
        pendingDelete.id
      ).unwrap();

      setPendingDelete(null);
    } catch {
      // Show toast here
    }
  }

  return (
    <div className="p-6 lg:p-8 space-y-6">

      <div className="flex items-center justify-between">

        <div>
          <h1 className="text-xl font-semibold text-[--ink]">
            Skill Categories
          </h1>

          <p className="mt-1 text-sm text-[--steel]">
            Manage labour skill categories and job types.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={handleCreate}
        >
          Add Skill Category
        </Button>

      </div>

      {isLoading && (
        <div className="p-6 text-sm text-[--steel]">
          Loading skill categories...
        </div>
      )}

      {isError && (
        <div className="p-6 text-sm text-[--rust]">
          Failed to load skill categories.

          <button
            onClick={() => refetch()}
            className="ml-2 underline"
          >
            Retry
          </button>
        </div>
      )}

      {!isLoading &&
        !isError &&
        !data?.data.length && (
          <EmptyState
            title="No skill categories"
          />
        )}

      {!isLoading &&
        !isError &&
        data?.data.length ? (

        <div className="overflow-hidden rounded-xl border border-[--line] bg-white">

          <Table>

            <Thead>

              <Tr className="border-b border-[--line] bg-[--paper]">

                <Th className="px-4 py-3 text-left">
                  #
                </Th>

                <Th className="px-4 py-3 text-left">
                  Job Type
                </Th>

                <Th className="px-4 py-3 text-left">
                  Skill Category
                </Th>

                <Th className="px-4 py-3 text-left">
                  Created
                </Th>

                <Th className="px-4 py-3 text-right">
                  Actions
                </Th>

              </Tr>

            </Thead>

            <Tbody>

              {data.data.map(
                (category, index) => (

                  <Tr
                    key={category.id}
                    className="border-b border-[--line] last:border-0 hover:bg-[--paper]/50"
                  >

                    <Td className="px-4 py-3 text-sm text-[--steel]">
                      {index + 1}
                    </Td>

                    <Td className="px-4 py-3 text-sm font-medium text-[--ink]">
                      {category.job_type}
                    </Td>

                    <Td className="px-4 py-3 text-sm text-[--ink]">
                      {category.name}
                    </Td>

                    <Td className="px-4 py-3 text-sm text-[--steel]">
                      {category.created_at
                        ? new Date(
                            category.created_at
                          ).toLocaleDateString()
                        : '—'}
                    </Td>

                    <Td className="px-4 py-3">

                      <div className="flex justify-end gap-3">

                        <button
                          onClick={() =>
                            handleView(category)
                          }
                          className="text-sm text-[--steel] hover:text-[--ink]"
                        >
                          View
                        </button>

                        <button
                          onClick={() =>
                            handleEdit(category)
                          }
                          className="text-sm text-[--navy] hover:underline"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() =>
                            setPendingDelete(category)
                          }
                          className="text-sm text-[--rust] hover:underline"
                        >
                          Delete
                        </button>

                      </div>

                    </Td>

                  </Tr>

                )
              )}

            </Tbody>

          </Table>

        </div>

      ) : null}

      {/* Create / Edit Drawer */}

      <Drawer
        open={drawerOpen}
        onClose={handleDrawerClose}
        title={
          editingCategory
            ? 'Edit Skill Category'
            : selectedCategory
              ? 'Skill Category'
              : 'Add Skill Category'
        }
        description={
          editingCategory
            ? 'Update the labour skill category.'
            : 'Create a new labour skill category.'
        }
      >

        {selectedCategory && !editingCategory ? (

          <div className="space-y-4">

            <div>
              <p className="text-xs text-[--steel]">
                Job Type
              </p>

              <p className="mt-1 text-sm font-medium text-[--ink]">
                {selectedCategory.job_type}
              </p>
            </div>

            <div>
              <p className="text-xs text-[--steel]">
                Skill Category
              </p>

              <p className="mt-1 text-sm font-medium text-[--ink]">
                {selectedCategory.name}
              </p>
            </div>

            <div>
              <p className="text-xs text-[--steel]">
                Created
              </p>

              <p className="mt-1 text-sm text-[--ink]">
                {new Date(
                  selectedCategory.created_at
                ).toLocaleString()}
              </p>
            </div>

            <div className="flex justify-end pt-4">

              <Button
                variant="secondary"
                onClick={handleDrawerClose}
              >
                Close
              </Button>

            </div>

          </div>

        ) : (

          <SkillCategoryFormModal
            category={editingCategory}
            onSaved={handleDrawerClose}
            onClose={handleDrawerClose}
          />

        )}

      </Drawer>

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete skill category"
        message={
          <>
            Delete{' '}
            <span className="font-medium text-slate-900">
              {pendingDelete?.name}
            </span>
            ?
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