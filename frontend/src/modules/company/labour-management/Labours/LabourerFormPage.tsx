import { useNavigate, useParams } from 'react-router-dom';
import LabourerForm from './LabourerForm';

export default function LabourerFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = !!id;

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-semibold text-slate-900">
        {isEdit ? 'Edit labourer' : 'Add labourer'}
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        {isEdit
          ? 'Update this labourer\u2019s details, primary skill, and sub skills.'
          : 'Create a new labourer and assign their primary and sub skills.'}
      </p>

      <div className="mt-6">
        <LabourerForm
          labourerId={isEdit ? Number(id) : undefined}
          onSaved={() => navigate('/labour/labourers')}
          onCancel={() => navigate('/labour/labourers')}
        />
      </div>
    </div>
  );
}
