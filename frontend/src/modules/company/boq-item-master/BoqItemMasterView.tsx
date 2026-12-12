import { Link, useNavigate, useParams } from 'react-router-dom';
import { useGetBoqItemMasterQuery } from './boqItemMasterApi';

export default function BoqItemMasterView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: item, isLoading, isError, refetch } = useGetBoqItemMasterQuery(Number(id));

  if (isLoading) {
    return <div className="mx-auto max-w-2xl px-4 py-8 text-slate-500">Loading item…</div>;
  }

  if (isError || !item) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8 text-red-600">
        Couldn&apos;t load this item.{' '}
        <button onClick={() => refetch()} className="underline">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{item.name}</h1>
          <p className="mt-1 text-sm text-slate-500">Code: {item.code}</p>
        </div>
        <span
          className={`h-fit rounded-full px-2 py-0.5 text-xs font-medium ${
            item.status === 'active'
              ? 'bg-green-100 text-green-700'
              : 'bg-slate-100 text-slate-600'
          }`}
        >
          {item.status}
        </span>
      </div>

      <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
        <Row label="Category" value={item.category ?? '—'} />
        <Row label="Default rate" value={item.default_rate != null ? `₹${Number(item.default_rate).toLocaleString('en-IN')}` : '—'} />
        <Row label="Unit" value={item.unit} />
        <Row label="Description" value={item.description ?? '—'} />
        <Row label="Default specification" value={item.default_specification ?? '—'} />
        <Row label="Created" value={new Date(item.created_at).toLocaleString()} />
        <Row label="Last updated" value={new Date(item.updated_at).toLocaleString()} />
        {item.deleted_at && (
          <Row label="Deleted" value={new Date(item.deleted_at).toLocaleString()} />
        )}
      </dl>

      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={() => navigate('/estimation/boq-item-masters')}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Back to list
        </button>
        <Link
          to={`/estimation/boq-item-masters/${item.id}/edit`}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          Edit item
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
