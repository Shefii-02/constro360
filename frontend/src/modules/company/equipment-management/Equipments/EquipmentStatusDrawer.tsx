import React, {
  useEffect,
  useState,
} from 'react';

import {
  useGetEquipmentQuery,
  useUpdateEquipmentStatusMutation,
  type EquipmentStatus,
} from './equipmentApi';

interface Props {
  equipmentId: number;

  onSaved: () => void;
}

const statuses: {
  value: EquipmentStatus;
  label: string;
  description: string;
}[] = [
  {
    value: 'available',
    label: 'Available',
    description:
      'Equipment is available for allocation or use.',
  },
  {
    value: 'in_use',
    label: 'In Use',
    description:
      'Equipment is currently being used on a project.',
  },
  {
    value: 'maintenance',
    label: 'Maintenance',
    description:
      'Equipment is currently under maintenance.',
  },
  {
    value: 'retired',
    label: 'Retired',
    description:
      'Equipment is no longer available for use.',
  },
];

export default function EquipmentStatusDrawer({
  equipmentId,
  onSaved,
}: Props) {
  const {
    data: equipment,
    isLoading,
  } =
    useGetEquipmentQuery(
      equipmentId
    );

  const [
    updateStatus,
    {
      isLoading:
        isSaving,
      error,
    },
  ] =
    useUpdateEquipmentStatusMutation();

  const [
    selectedStatus,
    setSelectedStatus,
  ] =
    useState<EquipmentStatus>(
      'available'
    );

  useEffect(() => {
    if (equipment) {
      setSelectedStatus(
        equipment.status
      );
    }
  }, [equipment]);

  if (isLoading || !equipment) {
    return (
      <div className="py-10 text-center text-sm text-slate-500">
        Loading equipment...
      </div>
    );
  }

  const handleSubmit =
    async (
      e: React.FormEvent
    ) => {
      e.preventDefault();

      try {
        await updateStatus({
          id: equipment.id,
          status:
            selectedStatus,
        }).unwrap();

        onSaved();
      } catch {
        // error displayed below
      }
    };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6"
    >

      {/* Equipment */}

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">

        <div className="text-sm font-semibold text-slate-900">
          {equipment.name}
        </div>

        <div className="mt-1 text-xs text-slate-500">
          {equipment.code}
        </div>

        <div className="mt-3">
          <StatusBadge
            status={
              equipment.status
            }
          />
        </div>

      </div>

      {/* Status */}

      <div>

        <label className="mb-2 block text-sm font-medium text-slate-700">
          Equipment status
        </label>

        <div className="space-y-2">

          {statuses.map(
            (item) => (
              <label
                key={
                  item.value
                }
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 ${
                  selectedStatus ===
                  item.value
                    ? 'border-slate-900 bg-slate-50'
                    : 'border-slate-200'
                }`}
              >

                <input
                  type="radio"
                  name="equipment_status"
                  value={
                    item.value
                  }
                  checked={
                    selectedStatus ===
                    item.value
                  }
                  onChange={() =>
                    setSelectedStatus(
                      item.value
                    )
                  }
                  className="mt-1"
                />

                <span>

                  <span className="block text-sm font-medium text-slate-900">
                    {item.label}
                  </span>

                  <span className="mt-1 block text-xs text-slate-500">
                    {
                      item.description
                    }
                  </span>

                </span>

              </label>
            )
          )}

        </div>

      </div>

      {/* Error */}

      {error && (
        <p className="text-sm text-red-600">
          Failed to update equipment status.
        </p>
      )}

      {/* Submit */}

      <div className="flex justify-end">

        <button
          type="submit"
          disabled={
            isSaving ||
            selectedStatus ===
              equipment.status
          }
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
        >
          {isSaving
            ? 'Updating...'
            : 'Update status'}
        </button>

      </div>

    </form>
  );
}

function StatusBadge({
  status,
}: {
  status: EquipmentStatus;
}) {
  const styles: Record<
    EquipmentStatus,
    string
  > = {
    available:
      'bg-emerald-100 text-emerald-700',

    in_use:
      'bg-blue-100 text-blue-700',

    maintenance:
      'bg-amber-100 text-amber-700',

    retired:
      'bg-slate-200 text-slate-700',
  };

  const labels: Record<
    EquipmentStatus,
    string
  > = {
    available: 'Available',
    in_use: 'In Use',
    maintenance: 'Maintenance',
    retired: 'Retired',
  };

  return (
    <span
      className={`rounded-full px-2 py-1 text-xs font-medium ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}