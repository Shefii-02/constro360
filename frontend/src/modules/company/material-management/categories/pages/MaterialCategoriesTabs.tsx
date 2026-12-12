import { useState } from 'react';
import {
  useGetMaterialCategoriesQuery,
  useDeleteMaterialCategoryMutation,
  type MaterialCategory,
} from '../api/materialCategoryApi';
import MaterialDrawer from '../..//materials/components/MaterialDrawer';
import CategoryFormModal from './CategoryFormModal';
import MaterialCategoriesTable from './MaterialCategoriesTable';
import ConfirmDialog from '../../../shared/components/ConfirmDialog';
import { Button, PageHeader } from '../../../shared/components/ui';
import { Drawer } from '../../../shared/components/ui/drawer';

export default function MaterialCategoriesTabs() {
  const { data, isLoading, isError, refetch } = useGetMaterialCategoriesQuery({ page: 1 });

  const [activeCategory, setActiveCategory] = useState<MaterialCategory | null>(null);
  const [editingCategory, setEditingCategory] = useState<MaterialCategory | null>(null);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<MaterialCategory | null>(null);

  const [deleteCategory, { isLoading: isDeleting }] = useDeleteMaterialCategoryMutation();

  const handleDeleteConfirm = async () => {
    if (!pendingDelete) return;
    try {
      await deleteCategory(pendingDelete.id).unwrap();
      if (activeCategory?.id === pendingDelete.id) setActiveCategory(null);
      setPendingDelete(null);
    } catch {
      // surface via app toast system
    }
  };

  return (
    <div className="p-6 lg:p-8 space-y-5">
      <PageHeader
        title="Categories"
        subtitle="Click a category to view and manage its materials. Drag rows to reorder."
        action={
          <div className="flex items-center gap-2">
            <Button variant="primary" onClick={() => setIsAddingCategory(true)}>
              + Add category
            </Button>
          </div>
        }
      />

      {isLoading && <p className="text-sm text-slate-500">Loading categories…</p>}

      {isError && (
        <p className="text-sm text-red-600">
          Failed to load categories.{' '}
          <button onClick={() => refetch()} className="underline">
            Retry
          </button>
        </p>
      )}

      {!isLoading && !isError && (
        <MaterialCategoriesTable
          categories={data?.data ?? []}
          onRowClick={setActiveCategory}
          onEdit={setEditingCategory}
          onDelete={setPendingDelete}
        />
      )}

      <MaterialDrawer category={activeCategory} onClose={() => setActiveCategory(null)} />

      <Drawer
        open={isAddingCategory}
        onClose={() => setIsAddingCategory(false)}
        title="Add category"
        description="Add a new category."
      >
        <CategoryFormModal
          open={isAddingCategory}
          onClose={() => setIsAddingCategory(false)}
          onSaved={() => setIsAddingCategory(false)} />
      </Drawer>


      <Drawer
        open={!!editingCategory}
        onClose={() => setEditingCategory(null)}
        title="Add category"
        description="Add a new category."
      >
        <CategoryFormModal
          open={!!editingCategory}
          category={editingCategory}
          onClose={() => setEditingCategory(null)}
          onSaved={() => setEditingCategory(null)} />
      </Drawer>


      {/* <CategoryFormModal
        open={isAddingCategory}
        onClose={() => setIsAddingCategory(false)}
        onSaved={() => setIsAddingCategory(false)}
      /> */}

      {/* <CategoryFormModal
        open={!!editingCategory}
        category={editingCategory}
        onClose={() => setEditingCategory(null)}
        onSaved={() => setEditingCategory(null)}
      /> */}

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete category"
        message={
          <>
            Delete <span className="font-medium text-slate-900">{pendingDelete?.name}</span>?
            Materials in this category will remain but should be reassigned.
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