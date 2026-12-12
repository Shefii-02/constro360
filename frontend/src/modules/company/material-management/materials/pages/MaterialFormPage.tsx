import { useNavigate, useParams } from 'react-router-dom';
import MaterialForm from './MaterialForm';

export default function MaterialFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = !!id;

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-semibold text-slate-900">
        {isEdit ? 'Edit material' : 'Add material'}
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        {isEdit ? 'Update the details for this material.' : 'Create a new material.'}
      </p>

      <div className="mt-6">
        <MaterialForm
          materialId={isEdit ? Number(id) : undefined}
          onSaved={() => navigate('/inventory/materials')}
          onCancel={() => navigate('/inventory/materials')}
        />
      </div>
    </div>
  );
}
