import React, {
  useState,
} from 'react';

import {
  useGetEquipmentQuery,
  useCreateEquipmentRateMutation,
} from './equipmentApi';

interface Props {
  equipmentId: number;

  onSaved: () => void;
}

export default function EquipmentRateDrawer({
  equipmentId,
  onSaved,
}: Props) {
  const {
    data: equipment,
    isLoading,
    isError,
  } =
    useGetEquipmentQuery(
      equipmentId
    );

  const [
    createRate,
    {
      isLoading:
        isSaving,
      error:
        saveError,
    },
  ] =
    useCreateEquipmentRateMutation();

  const [
    rate,
    setRate,
  ] = useState('');

  const [
    effectiveFrom,
    setEffectiveFrom,
  ] = useState('');

  const [
    validationError,
    setValidationError,
  ] = useState('');

  const handleSubmit =
    async (
      e: React.FormEvent
    ) => {
      e.preventDefault();

      setValidationError('');

      if (!rate || Number(rate) <= 0) {
        setValidationError(
          'Enter a valid rate.'
        );

        return;
      }

      if (!effectiveFrom) {
        setValidationError(
          'Effective date is required.'
        );

        return;
      }

      try {
        await createRate({
          equipmentId,
          payload: {
            rate: Number(rate),
            effective_from:
              effectiveFrom,
          },
        }).unwrap();

        setRate('');
        setEffectiveFrom('');

        onSaved();
      } catch {
        // API error shown below
      }
    };

  if (isLoading) {
    return (
      <div className="py-10 text-center text-sm text-slate-500">
        Loading equipment rates...
      </div>
    );
  }

  if (isError || !equipment) {
    return (
      <div className="py-10 text-center text-sm text-red-600">
        Failed to load equipment rates.
      </div>
    );
  }

  const rates = [
    ...(equipment.rates ?? []),
  ].sort(
    (a, b) =>
      new Date(
        b.effective_from
      ).getTime() -
      new Date(
        a.effective_from
      ).getTime()
  );

  return (
    <div className="space-y-6">

      {/* ===================================================== */}
      {/* EQUIPMENT */}
      {/* ===================================================== */}

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">

        <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
          Equipment
        </div>

        <div className="mt-1 font-semibold text-slate-900">
          {equipment.name}
        </div>

        <div className="mt-1 text-sm text-slate-500">
          {equipment.code}
        </div>

      </div>

         {/* ===================================================== */}
      {/* ADD NEW RATE */}
      {/* ===================================================== */}

      <div className="border-t border-slate-200 pt-6">

        <h3 className="text-sm font-semibold text-slate-900">
          Add new rate
        </h3>

        <p className="mt-1 text-xs text-slate-500">
          Adding a new rate will supersede the
          currently active rate automatically.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-4 space-y-4"
        >

          {/* Rate */}

          <label className="block">

            <span className="mb-1 block text-sm font-medium text-slate-700">
              Rate
            </span>

            <input
              type="number"
              min="0"
              step="0.01"
              value={rate}
              onChange={(e) =>
                setRate(
                  e.target.value
                )
              }
              placeholder="Enter rate"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
            />

          </label>

          {/* Effective from */}

          <label className="block">

            <span className="mb-1 block text-sm font-medium text-slate-700">
              Effective from
            </span>

            <input
              type="date"
              value={
                effectiveFrom
              }
              onChange={(e) =>
                setEffectiveFrom(
                  e.target.value
                )
              }
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
            />

          </label>

          {/* Validation */}

          {validationError && (
            <p className="text-sm text-red-600">
              {validationError}
            </p>
          )}

          {saveError && (
            <p className="text-sm text-red-600">
              Failed to add rate.
            </p>
          )}

          {/* Submit */}

          <div className="flex justify-end">

            <button
              type="submit"
              disabled={isSaving}
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
            >
              {isSaving
                ? 'Adding...'
                : 'Add rate'}
            </button>

          </div>

        </form>

      </div>

      {/* ===================================================== */}
      {/* EXISTING RATES */}
      {/* ===================================================== */}

      <div>

        <div className="mb-3 flex items-center justify-between">

          <h3 className="text-sm font-semibold text-slate-900">
            Rate history
          </h3>

          <span className="text-xs text-slate-400">
            Read only
          </span>

        </div>

        {rates.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500">
            No rates have been added yet.
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-slate-200">

            <table className="min-w-full text-sm">

              <thead className="bg-slate-50">

                <tr>

                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">
                    Rate
                  </th>

                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">
                    Effective from
                  </th>

                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">
                    Status
                  </th>

                </tr>

              </thead>

              <tbody className="divide-y divide-slate-100">

                {rates.map(
                  (item) => (
                    <tr
                      key={
                        item.id
                      }
                    >

                      <td className="px-4 py-3 font-medium text-slate-900">
                        ₹
                        {Number(
                          item.rate
                        ).toLocaleString(
                          'en-IN',
                          {
                            minimumFractionDigits: 2,
                          }
                        )}
                      </td>

                      <td className="px-4 py-3 text-slate-600">
                        {new Date(
                          item.effective_from
                        ).toLocaleDateString(
                          'en-IN'
                        )}
                      </td>

                      <td className="px-4 py-3">

                        <span
                          className={`rounded-full px-2 py-1 text-xs font-medium ${
                            item.status ===
                            'active'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {item.status}
                        </span>

                      </td>

                    </tr>
                  )
                )}

              </tbody>

            </table>

          </div>
        )}

      </div>

   

    </div>
  );
}