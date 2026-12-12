import { Link, useNavigate, useParams } from 'react-router-dom';
import { useGetMaterialQuery } from '../api/materialMasterApi';
import { useGetMaterialCategoryQuery } from '../../categories';

export default function MaterialView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: material, isLoading, isError, refetch } = useGetMaterialQuery(Number(id));
  const { data: category } = useGetMaterialCategoryQuery(material?.category_id as number, {
    skip: !material,
  });

  if (isLoading) {
    return <div className="mx-auto max-w-2xl px-4 py-8 text-slate-500">Loading material…</div>;
  }

  if (isError || !material) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8 text-red-600">
        Couldn&apos;t load this material.{' '}
        <button onClick={() => refetch()} className="underline">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">{material.name}</h1>
        <p className="mt-1 text-sm text-slate-500">Code: {material.code}</p>
      </div>

      <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
        <Row label="Category" value={category?.name ?? `#${material.category_id}`} />
        <Row label="Unit" value={material.unit} />
        <Row label="Reorder level" value={String(material.reorder_level)} />
        <Row label="Created" value={new Date(material.created_at).toLocaleString()} />
        <Row label="Last updated" value={new Date(material.updated_at).toLocaleString()} />
        {material.deleted_at && (
          <Row label="Deleted" value={new Date(material.deleted_at).toLocaleString()} />
        )}
      </dl>

      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={() => navigate('/inventory/materials')}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Back to list
        </button>
        <Link
          to={`/inventory/materials/${material.id}/edit`}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          Edit material
        </Link>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-3 gap-4 px-4 py-3">
      <dt className="text-sm font-medium text-slate-500">{label}</dt>
      <dd className="col-span-2 text-sm text-slate-800 whitespace-pre-wrap">{value}</dd>
    </div>
  );
}
