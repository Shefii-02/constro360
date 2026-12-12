import {
  useGetEquipmentQuery,
} from './equipmentApi';

interface Props {
  equipmentId: number;
  onEdit: () => void;
}

export default function EquipmentView({
  equipmentId,
  onEdit,
}: Props) {
  const {
    data: equipment,
    isLoading,
    isError,
    refetch,
  } =
    useGetEquipmentQuery(
      equipmentId
    );

  if (isLoading) {
    return (
      <div className="py-10 text-center text-sm text-slate-500">
        Loading equipment...
      </div>
    );
  }

  if (
    isError ||
    !equipment
  ) {
    return (
      <div className="py-10 text-center text-sm text-red-600">
        Could not load equipment.

        <button
          onClick={() => refetch()}
          className="ml-2 underline"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-xl font-semibold text-slate-900">
            {equipment.name}
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            {equipment.code}
          </p>
        </div>

        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
            equipment.status ===
            'available'
              ? 'bg-green-100 text-green-700'
              : 'bg-slate-100 text-slate-600'
          }`}
        >
          {equipment.status}
        </span>
      </div>

      {/* Details */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <Row
          label="Code"
          value={
            equipment.code
          }
        />

        <Row
          label="Name"
          value={
            equipment.name
          }
        />

        <Row
          label="Category"
          value={
            equipment
              .category ?? '—'
          }
        />

        <Row
          label="Unit"
          value={
            equipment.unit
          }
        />

        <Row
          label="Ownership"
          value={
            equipment.ownership_type
          }
        />

        <Row
          label="Status"
          value={
            equipment.status
          }
        />

        <Row
          label="Description"
          value={
            equipment.description ??
            '—'
          }
        />

        <Row
          label="Created"
          value={new Date(
            equipment.created_at
          ).toLocaleString()}
        />

        <Row
          label="Last updated"
          value={new Date(
            equipment.updated_at
          ).toLocaleString()}
        />

        {equipment.deleted_at && (
          <Row
            label="Deleted"
            value={new Date(
              equipment.deleted_at
            ).toLocaleString()}
          />
        )}
      </div>

      {/* Edit */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onEdit}
          disabled={
            !!equipment.deleted_at
          }
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
        >
          Edit equipment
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
    <div className="grid grid-cols-3 gap-4 border-b px-4 py-3 last:border-0">
      <div className="text-sm font-medium text-slate-500">
        {label}
      </div>

      <div className="col-span-2 whitespace-pre-wrap text-sm capitalize text-slate-800">
        {value}
      </div>
    </div>
  );
}