import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '../../shared/components/ui';

import {
  useDeleteBoqItemMutation,
  useDeleteBoqMutation,
  useGetBoqQuery,
  useApproveBoqMutation,
  useSubmitBoqForApprovalMutation,
  useCreateBoqRevisionMutation,
  useListEstimatesQuery,
} from '../api/estimationApi';

import type {
  BoqItem,
  BoqStatus,
} from '../types/estimation.types';

function formatCurrency(value: number | null | undefined) {
  if (value == null) return '₹0.00';

  return `₹${Number(value).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatNumber(value: number | null | undefined) {
  if (value == null) return '0';

  return Number(value).toLocaleString('en-IN', {
    maximumFractionDigits: 3,
  });
}

function getStatusTone(
  status: BoqStatus
): 'green' | 'rust' | 'navy' {
  switch (status) {
    case 'approved':
      return 'green';

    case 'rejected':
      return 'rust';

    default:
      return 'navy';
  }
}

export function BoqDetailsPage() {
  const { boqId } = useParams<{ boqId: string }>();

  const id = Number(boqId);

  const navigate = useNavigate();

  const [deleteBoqItem] = useDeleteBoqItemMutation();
  const [deleteBoq] = useDeleteBoqMutation();
  const [approveBoq] = useApproveBoqMutation();
  const [submitForApproval] = useSubmitBoqForApprovalMutation();
  const [createRevision] = useCreateBoqRevisionMutation();
  const { data: estimatesData } = useListEstimatesQuery({ boq_id: id }, { skip: Number.isNaN(id) });
  const estimates = estimatesData?.data ?? [];

  const {
    data: boq,
    isLoading,
    error,
    refetch,
  } = useGetBoqQuery(id, {
    skip: !boqId || Number.isNaN(id),
  });

  const [selectedItems, setSelectedItems] =
    useState<number[]>([]);

  const [saving, setSaving] = useState(false);

  // Hooks must all run before any early return below, or React sees a different hook count between renders.
  const totals = useMemo(() => {
    const items: BoqItem[] = boq?.items ?? [];
    let material = 0;
    let labour = 0;
    let equipment = 0;
    let other = 0;

    for (const item of items) {
      const amount =
        Number(item.quantity ?? 0) *
        Number(item.rate ?? 0);

      switch (item.item_type) {
        case 'material':
          material += amount;
          break;

        case 'labour':
          labour += amount;
          break;

        case 'equipment':
          equipment += amount;
          break;

        default:
          other += amount;
      }
    }

    const directCost =
      material +
      labour +
      equipment +
      other;

    return {
      material,
      labour,
      equipment,
      other,
      directCost,
    };
  }, [boq]);

  /*
   * ---------------------------------------------------------
   * LOADING / ERROR
   * ---------------------------------------------------------
   */

  if (isLoading) {
    return (
      <div className="p-6 lg:p-8 text-sm text-[--steel]">
        Loading BOQ…
      </div>
    );
  }

  if (error || !boq) {
    return (
      <div className="p-6 lg:p-8 space-y-4">
        <p className="text-sm text-[--rust]">
          Couldn't load this BOQ.
        </p>

        <Button
          variant="secondary"
          onClick={() => navigate(-1)}
        >
          Go Back
        </Button>
      </div>
    );
  }

  /*
   * ---------------------------------------------------------
   * ITEMS
   * ---------------------------------------------------------
   */

  const items: BoqItem[] = boq.items ?? [];

  /*
   * ---------------------------------------------------------
   * CALCULATIONS
   * ---------------------------------------------------------
   */



  /*
   * ---------------------------------------------------------
   * SELECTION
   * ---------------------------------------------------------
   */

  const allSelected =
    items.length > 0 &&
    selectedItems.length === items.length;

  function toggleItem(id: number) {
    setSelectedItems((current) =>
      current.includes(id)
        ? current.filter((itemId) => itemId !== id)
        : [...current, id]
    );
  }

  function toggleAll() {
    if (allSelected) {
      setSelectedItems([]);
      return;
    }

    setSelectedItems(
      items.map((item) => item.id)
    );
  }

  /*
   * ---------------------------------------------------------
   * DELETE SELECTED ITEMS
   * ---------------------------------------------------------
   */

  async function handleDeleteSelected() {
    if (!selectedItems.length) return;

    const confirmed = window.confirm(
      `Delete ${selectedItems.length} selected BOQ item(s)?`
    );

    if (!confirmed) return;

    try {
      await Promise.all(
        selectedItems.map((itemId) =>
          deleteBoqItem({
            boqId: id,
            itemId,
          }).unwrap()
        )
      );

      setSelectedItems([]);

      await refetch();
    } catch {
      window.alert(
        'Some BOQ items could not be deleted.'
      );
    }
  }

  /*
   * ---------------------------------------------------------
   * DELETE SINGLE ITEM
   * ---------------------------------------------------------
   */

  async function handleDeleteItem(
    item: BoqItem
  ) {
    const confirmed = window.confirm(
      `Delete "${item.description}" from this BOQ?`
    );

    if (!confirmed) return;

    try {
      await deleteBoqItem({
        boqId: id,
        itemId: item.id,
      }).unwrap();

      setSelectedItems((current) =>
        current.filter(
          (itemId) => itemId !== item.id
        )
      );

      await refetch();
    } catch {
      window.alert(
        'Could not delete this BOQ item.'
      );
    }
  }

  /*
   * ---------------------------------------------------------
   * DELETE BOQ
   * ---------------------------------------------------------
   */

  async function handleDeleteBoq() {
    if (!boq) return;

    const confirmed = window.confirm(
      `Delete BOQ "${boq.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      await deleteBoq(id).unwrap();

      navigate('/boqs');
    } catch {
      window.alert(
        'Could not delete this BOQ.'
      );
    }
  }

  /*
   * ---------------------------------------------------------
   * STATUS
   * ---------------------------------------------------------
   */

  function apiMessage(err: unknown, fallback: string) {
    const d = (err as { data?: { message?: string; errors?: Record<string, string[]> } })?.data;
    return d?.errors ? Object.values(d.errors).flat()[0] : d?.message ?? fallback;
  }

  async function handleApprove() {
    if (!boq) return;
    try {
      setSaving(true);
      await approveBoq(id).unwrap();
      await refetch();
    } catch (err) {
      window.alert(apiMessage(err, 'Could not approve this BOQ.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleSendForApproval() {
    try {
      setSaving(true);
      await submitForApproval(id).unwrap();
      window.alert('Sent for approval. You can follow it in Approvals.');
    } catch (err) {
      window.alert(apiMessage(err, 'Could not send this BOQ for approval.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleRevision() {
    try {
      setSaving(true);
      const revision = await createRevision(id).unwrap();
      navigate(`/boqs/${revision.id}`);
    } catch (err) {
      window.alert(apiMessage(err, 'Could not create a revision.'));
    } finally {
      setSaving(false);
    }
  }

  /*
   * ---------------------------------------------------------
   * CREATE ESTIMATE
   * ---------------------------------------------------------
   */

  function handleCreateEstimate() {
    if (!boq) return;

    if (boq.status !== 'approved') {
      window.alert(
        'BOQ must be approved before creating an estimate.'
      );

      return;
    }

    navigate(`/boqs/${id}/estimate`);
  }

  /*
   * ---------------------------------------------------------
   * RENDER
   * ---------------------------------------------------------
   */

  return (
    <div className="p-6 lg:p-8 space-y-6">

      {/* ---------------------------------------------------
          BACK
      --------------------------------------------------- */}

      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-[12.5px] text-[--steel] hover:text-[--ink]"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="w-4 h-4"
        >
          <path d="M15 18l-6-6 6-6" />
        </svg>

        Back
      </button>


      {/* ---------------------------------------------------
          HEADER
      --------------------------------------------------- */}

      <PageHeader
        title={boq.title || boq.name}
        subtitle={`${boq.boq_code} · ${boq.project_name ?? 'Construction BOQ'}`}
        action={
          <div className="flex items-center gap-2 flex-wrap">

            {boq.status !== 'approved' && (
              <Button
                variant="secondary"
                onClick={() =>
                  navigate(`/boqs/${id}/edit`)
                }
              >
                Edit BOQ
              </Button>
            )}

            <Button
              variant="secondary"
              onClick={handleCreateEstimate}
              disabled={
                boq.status !== 'approved'
              }
            >
              Create Estimate
            </Button>

            {boq.status !== 'approved' && (
              <Button
                variant="secondary"
                onClick={handleDeleteBoq}
              >
                Delete
              </Button>
            )}

          </div>
        }
      />


      {/* ---------------------------------------------------
          BOQ INFORMATION
      --------------------------------------------------- */}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">

        <div className="bg-white border border-[--line] rounded-xl p-4">
          <div className="text-[12px] text-[--steel]">
            BOQ Code
          </div>

          <div className="mt-1 text-[16px] font-medium text-[--ink]">
            {boq.boq_code}
          </div>
        </div>

        <div className="bg-white border border-[--line] rounded-xl p-4">
          <div className="text-[12px] text-[--steel]">
            Revision
          </div>

          <div className="mt-1 text-[16px] font-medium text-[--ink]">
            R{boq.revision ?? 1}
          </div>
        </div>

        <div className="bg-white border border-[--line] rounded-xl p-4">
          <div className="text-[12px] text-[--steel]">
            Status
          </div>

          <div className="mt-2">
            <Badge
              tone={getStatusTone(
                boq.status
              )}
            >
              {boq.status}
            </Badge>
          </div>
        </div>

        <div className="bg-white border border-[--line] rounded-xl p-4">
          <div className="text-[12px] text-[--steel]">
            Total BOQ Cost
          </div>

          <div className="mt-1 text-[18px] font-semibold text-[--ink]">
            {formatCurrency(
              totals.directCost
            )}
          </div>
        </div>

      </div>


      {/* ---------------------------------------------------
          PROJECT / OPPORTUNITY DETAILS
      --------------------------------------------------- */}

      <div className="bg-white border border-[--line] rounded-xl p-5">

        <h2 className="text-[15px] font-semibold text-[--ink] mb-4">
          Project Details
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">

          <Info
            label="Client"
            value={
              boq.client?.name ??
              '—'
            }
          />

          <Info
            label="Opportunity"
            value={
              boq.opportunity?.name ??
              '—'
            }
          />

          <Info
            label="Project"
            value={
              boq.project_name ??
              '—'
            }
          />

          <Info
            label="Prepared By"
            value={
              boq.created_by?.name ??
              '—'
            }
          />

        </div>

        {boq.description && (
          <div className="mt-4">
            <div className="text-[12px] text-[--steel] mb-1">
              Description
            </div>

            <p className="text-[13px] text-[--ink] whitespace-pre-wrap">
              {boq.description}
            </p>
          </div>
        )}

      </div>


      {/* ---------------------------------------------------
          STATUS CONTROL
      --------------------------------------------------- */}

      <div className="bg-white border border-[--line] rounded-xl p-5">

        <div className="flex items-center justify-between gap-4">

          <div>
            <h2 className="text-[15px] font-semibold text-[--ink]">
              BOQ Status
            </h2>

            <p className="text-[12px] text-[--steel] mt-1">
              A BOQ needs a linked project or lead. Where an approval workflow is set up, send it for approval; otherwise approve directly. Approving locks the lines — use a new revision to change it.
            </p>
          </div>

          {boq.status === 'approved' ? (
            <Button variant="secondary" disabled={saving} onClick={handleRevision}>New revision</Button>
          ) : (
            <div className="flex gap-2">
              <Button variant="secondary" disabled={saving || !items.length} onClick={handleSendForApproval}>Send for approval</Button>
              <Button variant="primary" disabled={saving || !items.length} onClick={handleApprove}>Approve BOQ</Button>
            </div>
          )}

        </div>

      </div>


      {/* ---------------------------------------------------
          COST SUMMARY
      --------------------------------------------------- */}

      <div className="bg-white border border-[--line] rounded-xl p-5">

        <h2 className="text-[15px] font-semibold text-[--ink] mb-4">
          BOQ Cost Summary
        </h2>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

          <CostCard
            label="Material"
            value={totals.material}
          />

          <CostCard
            label="Labour"
            value={totals.labour}
          />

          <CostCard
            label="Equipment"
            value={totals.equipment}
          />

          <CostCard
            label="Other"
            value={totals.other}
          />

        </div>

        <div className="mt-5 pt-4 border-t border-[--line] flex justify-between">

          <span className="text-[13px] text-[--steel]">
            Direct Cost
          </span>

          <span className="text-[18px] font-semibold text-[--ink]">
            {formatCurrency(
              totals.directCost
            )}
          </span>

        </div>

      </div>


      {/* ---------------------------------------------------
          ESTIMATES
      --------------------------------------------------- */}

      <div className="bg-white border border-[--line] rounded-xl overflow-hidden">
        <div className="p-5">
          <h2 className="text-[15px] font-semibold text-[--ink]">Estimates</h2>
          <p className="text-[12px] text-[--steel] mt-1">{estimates.length} estimate(s) from this BOQ</p>
        </div>
        {!estimates.length ? (
          <div className="p-6 pt-0">
            <EmptyState title="No estimates yet." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <Thead>
                <Tr className="border-b border-[--line] bg-[--paper]">
                  <Th className="px-4 py-3">Estimate</Th>
                  <Th className="px-4 py-3">Revision</Th>
                  <Th className="px-4 py-3">Status</Th>
                  <Th className="px-4 py-3 text-right">Total</Th>
                </Tr>
              </Thead>
              <Tbody>
                {estimates.map((est) => (
                  <Tr key={est.id} className="cursor-pointer hover:bg-[--paper]" onClick={() => navigate(`/estimates/${est.id}`)}>
                    <Td className="px-4 py-3 font-medium text-[--navy]">{est.estimate_number}</Td>
                    <Td className="px-4 py-3">R{est.revision ?? 1}</Td>
                    <Td className="px-4 py-3"><Badge tone={est.status === 'approved' ? 'green' : 'navy'}>{est.status}</Badge></Td>
                    <Td className="px-4 py-3 text-right">{formatCurrency(est.total_amount)}</Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </div>
        )}
      </div>

      {/* ---------------------------------------------------
          ITEMS
      --------------------------------------------------- */}

      <div className="bg-white border border-[--line] rounded-xl overflow-hidden">

        <div className="p-5 flex items-center justify-between gap-4">

          <div>
            <h2 className="text-[15px] font-semibold text-[--ink]">
              BOQ Items
            </h2>

            <p className="text-[12px] text-[--steel] mt-1">
              {items.length} item(s)
            </p>
          </div>

          <div className="flex items-center gap-2">

            {selectedItems.length > 0 && (
              <Button
                variant="secondary"
                onClick={
                  handleDeleteSelected
                }
              >
                Delete Selected (
                {selectedItems.length})
              </Button>
            )}

            {boq.status !== 'approved' && (
              <Button
                variant="primary"
                onClick={() =>
                  navigate(
                    `/boqs/${id}/items/new`
                  )
                }
              >
                Add BOQ Item
              </Button>
            )}

          </div>

        </div>


        {!items.length ? (
          <div className="p-6">
            <EmptyState
              title="No BOQ items yet."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">

            <Table>

              <Thead>
                <Tr className="border-b border-[--line] bg-[--paper]">

                  <Th className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                    />
                  </Th>

                  <Th className="px-4 py-3">
                    #
                  </Th>

                  <Th className="px-4 py-3">
                    Description
                  </Th>

                  <Th className="px-4 py-3">
                    Type
                  </Th>

                  <Th className="px-4 py-3">
                    Qty
                  </Th>

                  <Th className="px-4 py-3">
                    Unit
                  </Th>

                  <Th className="px-4 py-3">
                    Rate
                  </Th>

                  <Th className="px-4 py-3">
                    Amount
                  </Th>

                  <Th className="px-4 py-3">
                    Actions
                  </Th>

                </Tr>
              </Thead>

              <Tbody>

                {items.map(
                  (item, index) => {

                    const amount =
                      Number(
                        item.quantity ?? 0
                      ) *
                      Number(
                        item.rate ?? 0
                      );

                    return (
                      <Tr
                        key={item.id}
                        className="border-b border-[--line]"
                      >

                        <Td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selectedItems.includes(
                              item.id
                            )}
                            onChange={() =>
                              toggleItem(
                                item.id
                              )
                            }
                          />
                        </Td>

                        <Td className="px-4 py-3 text-[13px]">
                          {index + 1}
                        </Td>

                        <Td className="px-4 py-3">

                          <div className="text-[13px] font-medium text-[--ink]">
                            {item.description}
                          </div>

                          {item.code && (
                            <div className="text-[11px] text-[--steel] mt-0.5">
                              {item.code}
                            </div>
                          )}

                        </Td>

                        <Td className="px-4 py-3 text-[13px] capitalize">
                          {item.item_type}
                        </Td>

                        <Td className="px-4 py-3 text-[13px]">
                          {formatNumber(
                            item.quantity
                          )}
                        </Td>

                        <Td className="px-4 py-3 text-[13px]">
                          {item.unit ?? '—'}
                        </Td>

                        <Td className="px-4 py-3 text-[13px]">
                          {formatCurrency(
                            item.rate
                          )}
                        </Td>

                        <Td className="px-4 py-3 text-[13px] font-medium">
                          {formatCurrency(
                            amount
                          )}
                        </Td>

                        <Td className="px-4 py-3">

                          <div className="flex items-center gap-3">

                            <button
                              className="text-[--navy] hover:underline text-[13px]"
                              onClick={() =>
                                navigate(
                                  `/boqs/${id}/items/${item.id}/edit`
                                )
                              }
                            >
                              Edit
                            </button>

                            <button
                              className="text-[--rust] hover:underline text-[13px]"
                              onClick={() =>
                                handleDeleteItem(
                                  item
                                )
                              }
                            >
                              Delete
                            </button>

                          </div>

                        </Td>

                      </Tr>
                    );
                  }
                )}

              </Tbody>

            </Table>

          </div>
        )}

      </div>

    </div>
  );
}


/*
 * ---------------------------------------------------------
 * SMALL COMPONENTS
 * ---------------------------------------------------------
 */

function Info({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <div className="text-[12px] text-[--steel]">
        {label}
      </div>

      <div className="text-[13.5px] text-[--ink] mt-1">
        {value}
      </div>
    </div>
  );
}


function CostCard({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="border border-[--line] rounded-lg p-3">

      <div className="text-[11.5px] text-[--steel]">
        {label}
      </div>

      <div className="text-[15px] font-semibold text-[--ink] mt-1">
        {formatCurrency(value)}
      </div>

    </div>
  );
}