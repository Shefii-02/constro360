import { useGetLabourerQuery } from './labourerQueries';

interface Props {
  labourerId: number;
  onEdit: () => void;
}

export default function LabourerView({
  labourerId,
  onEdit,
}: Props) {
  const {
    data: labourer,
    isLoading,
    isError,
    refetch,
  } = useGetLabourerQuery(labourerId);

  if (isLoading) {
    return (
      <div className="py-10 text-center text-sm text-slate-500">
        Loading labourer...
      </div>
    );
  }

  if (isError || !labourer) {
    return (
      <div className="py-10 text-center">
        <p className="text-sm text-red-600">
          Failed to load labourer.
        </p>

        <button
          type="button"
          onClick={() => refetch()}
          className="mt-2 text-sm text-slate-700 underline"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-semibold text-slate-900">
            {labourer.name}
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            {labourer.phone}
          </p>
        </div>

        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
            labourer.status === 'active'
              ? 'bg-green-100 text-green-700'
              : 'bg-slate-100 text-slate-600'
          }`}
        >
          {labourer.status}
        </span>
      </div>

      {/* Details */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <Row
          label="Name"
          value={labourer.name}
        />

        <Row
          label="Phone"
          value={labourer.phone}
        />

        {/* Primary Skill */}
        <div className="grid grid-cols-3 gap-4 border-b px-4 py-4">
          <div className="text-sm font-medium text-slate-500">
            Primary skill
          </div>

          <div className="col-span-2">
            {labourer.primary_skill ? (
              <span className="inline-flex rounded-full bg-slate-900 px-3 py-1 text-xs font-medium text-white">
                {labourer.primary_skill.name}
              </span>
            ) : (
              <span className="text-sm text-slate-400">
                —
              </span>
            )}
          </div>
        </div>

        {/* All Skills */}
        <div className="border-b px-4 py-4">
          <p className="mb-3 text-sm font-medium text-slate-500">
            Skills
          </p>

          {labourer.skills && labourer.skills.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {labourer.skills.map((skill) => {
                const isPrimary =
                  skill.id === labourer.skill_category_id;

                return (
                  <span
                    key={skill.id}
                    className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${
                      isPrimary
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {skill.name}

                    {isPrimary && (
                      <span className="ml-1.5 opacity-70">
                        · Primary
                      </span>
                    )}
                  </span>
                );
              })}
            </div>
          ) : (
            <span className="text-sm text-slate-400">
              No skills assigned.
            </span>
          )}
        </div>

        <Row
          label="ID proof no."
          value={labourer.id_proof_no || '—'}
        />

        <Row
          label="Join date"
          value={formatDate(labourer.join_date)}
        />

        <Row
          label="Created"
          value={formatDateTime(labourer.created_at)}
        />

        <Row
          label="Last updated"
          value={formatDateTime(labourer.updated_at)}
        />

        {labourer.deleted_at && (
          <Row
            label="Deleted"
            value={formatDateTime(labourer.deleted_at)}
          />
        )}
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={onEdit}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          Edit labourer
        </button>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="grid grid-cols-3 gap-4 border-b px-4 py-3 last:border-b-0">
      <div className="text-sm font-medium text-slate-500">
        {label}
      </div>

      <div className="col-span-2 break-words text-sm text-slate-800">
        {value}
      </div>
    </div>
  );
}

function formatDate(value: string | null | undefined) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString();
}

function formatDateTime(value: string | null | undefined) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString();
}