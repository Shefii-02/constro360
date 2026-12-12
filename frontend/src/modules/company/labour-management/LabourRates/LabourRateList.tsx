import {
  useMemo,
  useState,
} from 'react';

import {
  useGetLabourRatesQuery,
  useDeleteLabourRateMutation,
  type LabourRate,
  type LabourRateStatus,
} from './labourRateApi';

import {
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Button,
  EmptyState,
} from '../../shared/components/ui';

import {
  Drawer,
} from '../../shared/components/ui/drawer';

import ConfirmDialog from '../ConfirmDialog';

import LabourRateForm
  from './LabourRateForm';

export default function LabourRateList() {
  const [
    labourTypeId,
    setLabourTypeId,
  ] = useState<number | ''>('');

  const [
    status,
    setStatus,
  ] = useState<
    LabourRateStatus | ''
  >('');

  const [page, setPage] =
    useState(1);

  const [
    selectedRate,
    setSelectedRate,
  ] = useState<LabourRate | null>(
    null
  );

  const [
    editingRate,
    setEditingRate,
  ] = useState<LabourRate | null>(
    null
  );

  const [
    drawerOpen,
    setDrawerOpen,
  ] = useState(false);

  const [
    pendingDelete,
    setPendingDelete,
  ] = useState<LabourRate | null>(
    null
  );

  const filters = useMemo(
    () => ({
      labour_type_id:
        labourTypeId || undefined,

      status:
        status || undefined,

      page,
    }),
    [
      labourTypeId,
      status,
      page,
    ]
  );

  const {
    data,
    isLoading,
    isFetching,
    isError,
    refetch,
  } =
    useGetLabourRatesQuery(
      filters
    );

  const [
    deleteRate,
    {
      isLoading: isDeleting,
    },
  ] =
    useDeleteLabourRateMutation();

  function handleCreate() {
    setSelectedRate(null);
    setEditingRate(null);
    setDrawerOpen(true);
  }

  function handleView(
    rate: LabourRate
  ) {
    setSelectedRate(rate);
    setEditingRate(null);
    setDrawerOpen(true);
  }

  function handleEdit(
    rate: LabourRate
  ) {
    setEditingRate(rate);
    setSelectedRate(null);
    setDrawerOpen(true);
  }

  function handleClose() {
    setDrawerOpen(false);
    setSelectedRate(null);
    setEditingRate(null);
  }

  async function handleDelete() {
    if (!pendingDelete) {
      return;
    }

    try {
      await deleteRate(
        pendingDelete.id
      ).unwrap();

      setPendingDelete(null);
    } catch {
      // toast
    }
  }

  return (
    <div className="p-6 lg:p-8 space-y-6">

      {/* Header */}

      <div className="flex items-center justify-between">

        <div>
          <h1 className="text-xl font-semibold text-[--ink]">
            Labour Rates
          </h1>

          <p className="mt-1 text-sm text-[--steel]">
            Manage labour rate history
            used for estimation and BOQ.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={handleCreate}
        >
          Add Labour Rate
        </Button>

      </div>

      {/* Filters */}

      <div className="flex flex-wrap gap-3">

        <input
          type="number"
          placeholder="Labour Type ID"
          value={labourTypeId}
          onChange={(e) => {
            setLabourTypeId(
              e.target.value
                ? Number(e.target.value)
                : ''
            );

            setPage(1);
          }}
          className="w-48 rounded-md border border-[--line] px-3 py-2 text-sm"
        />

        <select
          value={status}
          onChange={(e) => {
            setStatus(
              e.target.value as
              | LabourRateStatus
              | ''
            );

            setPage(1);
          }}
          className="rounded-md border border-[--line] px-3 py-2 text-sm"
        >
          <option value="">
            All Statuses
          </option>

          <option value="active">
            Active
          </option>

          <option value="inactive">
            Inactive
          </option>
        </select>

      </div>

      {/* Loading */}

      {isLoading && (
        <div className="p-6 text-sm text-[--steel]">
          Loading labour rates...
        </div>
      )}

      {/* Error */}

      {isError && (
        <div className="p-6 text-sm text-[--rust]">
          Failed to load labour
          rates.

          <button
            onClick={() => refetch()}
            className="ml-2 underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Empty */}

      {!isLoading &&
        !isError &&
        !data?.data.length && (
          <EmptyState
            title="No labour rates"
          />
        )}

      {/* Table */}

      {!isLoading &&
        !isError &&
        data?.data.length ? (

        <div className="overflow-hidden rounded-xl border border-[--line] bg-white">

          <Table>

            <Thead>

              <Tr className="border-b border-[--line] bg-[--paper]">

                <Th className="px-4 py-3 text-left">
                  #
                </Th>

                <Th className="px-4 py-3 text-left">
                  Labour Type
                </Th>

                <Th className="px-4 py-3 text-left">
                  Rate
                </Th>

                <Th className="px-4 py-3 text-left">
                  Effective From - To
                </Th>



                <Th className="px-4 py-3 text-left">
                  Source
                </Th>

                <Th className="px-4 py-3 text-left">
                  Status
                </Th>

                <Th className="px-4 py-3 text-right">
                  Actions
                </Th>

              </Tr>

            </Thead>

            <Tbody>

              {data.data.map(
                (rate, index) => (

                  <Tr
                    key={rate.id}
                    className="border-b border-[--line] last:border-0 hover:bg-[--paper]/50"
                  >

                    <Td className="px-4 py-3 text-sm text-[--steel]">
                      {(page - 1) * 20 +
                        index +
                        1}
                    </Td>

                    <Td className="px-4 py-3">

                      <div className="text-sm font-medium text-[--ink]">
                        {rate.labour_type?.name ??
                          `#${rate.labour_type_id}`}
                      </div>

                      {rate.labour_type?.code && (
                        <div className="text-xs text-[--steel]">
                          {rate.labour_type.code}
                        </div>
                      )}

                    </Td>

                    <Td className="px-4 py-3 text-sm font-medium text-[--ink]">
                      ₹ {Number(rate.rate).toFixed(2)}
                    </Td>

                    <Td className="px-4 py-3 text-sm text-[--steel]">
                      {formatDate(
                        rate.effective_from
                      )} - {rate.effective_to
                        ? formatDate(
                          rate.effective_to
                        )
                        : '—'}
                    </Td>



                    <Td className="px-4 py-3 text-sm capitalize text-[--steel]">
                      {rate.source}
                    </Td>

                    <Td className="px-4 py-3">

                      <span
                        className={
                          rate.status ===
                            'active'
                            ? 'rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700'
                            : 'rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600'
                        }
                      >
                        {rate.status}
                      </span>

                    </Td>

                    <Td className="px-4 py-3">

                      <div className="flex justify-end gap-3">

                        <button
                          onClick={() =>
                            handleView(
                              rate
                            )
                          }
                          className="text-sm text-[--steel] hover:text-[--ink]"
                        >
                          View
                        </button>

                        <button
                          onClick={() =>
                            handleEdit(
                              rate
                            )
                          }
                          className="text-sm text-[--navy] hover:underline"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() =>
                            setPendingDelete(
                              rate
                            )
                          }
                          className="text-sm text-[--rust] hover:underline"
                        >
                          Delete
                        </button>

                      </div>

                    </Td>

                  </Tr>

                )
              )}

            </Tbody>

          </Table>

        </div>

      ) : null}

      {/* Pagination */}

      {data &&
        data.meta.last_page >
        1 && (

          <div className="flex items-center justify-between text-sm text-[--steel]">

            <span>
              Page{' '}
              {data.meta.current_page}{' '}
              of{' '}
              {data.meta.last_page}
              {' · '}
              {data.meta.total}
              {' rates'}

              {isFetching &&
                ' · refreshing...'}
            </span>

            <div className="flex gap-2">

              <Button
                variant="secondary"
                disabled={
                  data.meta
                    .current_page <= 1
                }
                onClick={() =>
                  setPage((p) =>
                    Math.max(
                      1,
                      p - 1
                    )
                  )
                }
              >
                Previous
              </Button>

              <Button
                variant="secondary"
                disabled={
                  data.meta
                    .current_page >=
                  data.meta.last_page
                }
                onClick={() =>
                  setPage((p) =>
                    Math.min(
                      data.meta.last_page,
                      p + 1
                    )
                  )
                }
              >
                Next
              </Button>

            </div>

          </div>
        )}

      {/* Drawer */}

      <Drawer
        open={drawerOpen}
        onClose={handleClose}
        title={
          editingRate
            ? 'Edit Labour Rate'
            : selectedRate
              ? 'Labour Rate'
              : 'Add Labour Rate'
        }
        description={
          editingRate
            ? 'Update the labour rate.'
            : selectedRate
              ? 'View labour rate details.'
              : 'Create a new labour rate.'
        }
      >

        {selectedRate &&
          !editingRate ? (

          <LabourRateView
            rate={selectedRate}
            onEdit={() =>
              handleEdit(
                selectedRate
              )
            }
            onClose={
              handleClose
            }
          />

        ) : (

          <LabourRateForm
            rate={
              editingRate
            }
            onSaved={
              handleClose
            }
            onClose={
              handleClose
            }
          />

        )}

      </Drawer>

      {/* Delete */}

      <ConfirmDialog
        open={
          !!pendingDelete
        }
        title="Delete labour rate"
        message={
          <>
            Permanently delete
            this labour rate for{' '}
            <span className="font-medium text-slate-900">
              {pendingDelete
                ?.labour_type
                ?.name ??
                `#${pendingDelete?.labour_type_id}`}
            </span>
            ?

            <br />

            <span className="text-xs text-[--rust]">
              This action cannot be
              undone.
            </span>
          </>
        }
        confirmLabel="Delete Permanently"
        isBusy={isDeleting}
        onConfirm={
          handleDelete
        }
        onCancel={() =>
          setPendingDelete(null)
        }
      />

    </div>
  );
}

function LabourRateView({
  rate,
  onEdit,
  onClose,
}: {
  rate: LabourRate;
  onEdit: () => void;
  onClose: () => void;
}) {
  return (
    <div className="space-y-5">

      <Detail
        label="Labour Type"
        value={
          rate.labour_type
            ? `${rate.labour_type.code} — ${rate.labour_type.name}`
            : `#${rate.labour_type_id}`
        }
      />

      <Detail
        label="Rate"
        value={`₹ ${Number(rate.rate).toFixed(2)}`}
      />

      <Detail
        label="Effective From"
        value={formatDate(
          rate.effective_from
        )}
      />

      <Detail
        label="Effective To"
        value={
          rate.effective_to
            ? formatDate(
              rate.effective_to
            )
            : 'No expiry'
        }
      />

      <Detail
        label="Source"
        value={rate.source}
      />

      <Detail
        label="Status"
        value={rate.status}
      />

      <Detail
        label="Notes"
        value={
          rate.notes || '—'
        }
      />

      <Detail
        label="Created"
        value={
          rate.created_at
            ? new Date(
              rate.created_at
            ).toLocaleString()
            : '—'
        }
      />

      <Detail
        label="Updated"
        value={
          rate.updated_at
            ? new Date(
              rate.updated_at
            ).toLocaleString()
            : '—'
        }
      />

      <div className="flex justify-end gap-3 pt-4">

        <Button
          variant="secondary"
          onClick={onClose}
        >
          Close
        </Button>

        <Button
          variant="primary"
          onClick={onEdit}
        >
          Edit
        </Button>

      </div>

    </div>
  );
}

function Detail({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="text-xs text-[--steel]">
        {label}
      </p>

      <p className="mt-1 text-sm font-medium text-[--ink] whitespace-pre-wrap">
        {value}
      </p>
    </div>
  );
}

function formatDate(
  value: string
) {
  if (!value) {
    return '—';
  }

  return new Date(
    value
  ).toLocaleDateString();
}