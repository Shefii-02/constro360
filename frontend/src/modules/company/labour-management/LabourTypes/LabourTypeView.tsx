
import type { LabourType } from './labourTypeApi';

interface LabourTypeViewProps {
  labourType: LabourType;
  onEdit: () => void;
  onClose: () => void;
}

export default function LabourTypeView({
  labourType,
  onEdit,
  onClose,
}: LabourTypeViewProps) {
  return (
    <div className="space-y-5">

      <div className="flex items-start justify-between">

        <div>
          <h2 className="text-lg font-semibold text-[--ink]">
            {labourType.name}
          </h2>

          <p className="mt-1 text-sm text-[--steel]">
            {labourType.code}
          </p>
        </div>

        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
            labourType.status === 'active'
              ? 'bg-green-100 text-green-700'
              : 'bg-slate-100 text-slate-600'
          }`}
        >
          {labourType.status}
        </span>

      </div>

      <div className="divide-y divide-[--line] rounded-lg border border-[--line] bg-white">

        <Row
          label="Code"
          value={labourType.code}
        />

        <Row
          label="Name"
          value={labourType.name}
        />

        <Row
          label="Category"
          value={labourType.category ?? '—'}
        />

        <Row
          label="Unit"
          value={labourType.unit}
        />

        <Row
          label="Status"
          value={labourType.status}
        />

        <Row
          label="Description"
          value={
            labourType.description ?? '—'
          }
        />

        <Row
          label="Created"
          value={
            labourType.created_at
              ? new Date(
                  labourType.created_at
                ).toLocaleString()
              : '—'
          }
        />

        <Row
          label="Updated"
          value={
            labourType.updated_at
              ? new Date(
                  labourType.updated_at
                ).toLocaleString()
              : '—'
          }
        />

        {labourType.deleted_at && (
          <Row
            label="Deleted"
            value={new Date(
              labourType.deleted_at
            ).toLocaleString()}
          />
        )}

      </div>

      <div className="flex justify-end gap-3 pt-2">

        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Close
        </button>

        {!labourType.deleted_at && (
          <button
            type="button"
            onClick={onEdit}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
          >
            Edit
          </button>
        )}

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
    <div className="grid grid-cols-3 gap-4 px-4 py-3">

      <div className="text-sm font-medium text-[--steel]">
        {label}
      </div>

      <div className="col-span-2 whitespace-pre-wrap text-sm text-[--ink]">
        {value}
      </div>

    </div>
  );
}