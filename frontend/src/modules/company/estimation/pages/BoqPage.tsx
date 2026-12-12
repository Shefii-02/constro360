import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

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
  useDeleteBoqMutation,
  useListBoqsQuery,
} from '../api/estimationApi';

import type {
  Boq,
  BoqStatus,
} from '../types/estimation.types';

function formatCurrency(value?: number | null) {
  if (value == null) return '₹0';

  return `₹${Number(value).toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  })}`;
}

function statusTone(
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

export function BoqPage() {
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<
    BoqStatus | 'all'
  >('all');

  const {
    data,
    isLoading,
  } = useListBoqsQuery({
    page: 1,
    per_page: 50,
    search: search || undefined,
    status:
      status === 'all'
        ? undefined
        : status,
  });

  const [deleteBoq] =
    useDeleteBoqMutation();

  const boqs: Boq[] = data?.data ?? [];

  async function handleDelete(
    boq: Boq
  ) {
    const confirmed = window.confirm(
      `Delete BOQ "${boq.name}"?`
    );

    if (!confirmed) return;

    try {
      await deleteBoq(boq.id).unwrap();
    } catch {
      window.alert(
        'Could not delete this BOQ.'
      );
    }
  }

  return (
    <div className="p-6 lg:p-8 space-y-6">

      <PageHeader
        title="BOQ Management"
        subtitle="Prepare, review and manage construction Bills of Quantities."
        action={
          <Button
            variant="primary"
            onClick={() =>
              navigate('/boqs/new')
            }
          >
            Create BOQ
          </Button>
        }
      />

      {/* Filters */}

      <div className="bg-white border border-[--line] rounded-xl p-4">

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">

          <input
            type="text"
            placeholder="Search BOQ..."
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
            className="w-full border border-[--line] rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[--navy]"
          />

          <select
            value={status}
            onChange={(e) =>
              setStatus(
                e.target.value as
                  | BoqStatus
                  | 'all'
              )
            }
            className="border border-[--line] rounded-lg px-3 py-2 text-sm bg-white"
          >
            <option value="all">
              All Status
            </option>

            <option value="draft">
              Draft
            </option>

            <option value="approved">
              Approved
            </option>
          </select>

        </div>

      </div>

      {/* List */}

      <div className="bg-white border border-[--line] rounded-xl overflow-hidden">

        {isLoading ? (
          <div className="p-6 text-sm text-[--steel]">
            Loading BOQs…
          </div>
        ) : !boqs.length ? (
          <div className="p-6">
            <EmptyState
              title="No BOQs found."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">

            <Table>

              <Thead>
                <Tr className="border-b border-[--line] bg-[--paper]">

                  <Th className="px-4 py-3">
                    BOQ
                  </Th>

                  <Th className="px-4 py-3">
                    Client
                  </Th>

                  <Th className="px-4 py-3">
                    Opportunity
                  </Th>

                  <Th className="px-4 py-3">
                    Revision
                  </Th>

                  <Th className="px-4 py-3">
                    Items
                  </Th>

                  <Th className="px-4 py-3">
                    Amount
                  </Th>

                  <Th className="px-4 py-3">
                    Status
                  </Th>

                  <Th className="px-4 py-3">
                    Actions
                  </Th>

                </Tr>
              </Thead>

              <Tbody>

                {boqs.map((boq) => (

                  <Tr
                    key={boq.id}
                    className="border-b border-[--line] hover:bg-[--paper]"
                  >

                    <Td className="px-4 py-3">

                      <button
                        onClick={() =>
                          navigate(
                            `/boqs/${boq.id}`
                          )
                        }
                        className="text-left"
                      >
                        <div className="text-[13px] font-medium text-[--navy] hover:underline">
                          {boq.name}
                        </div>

                        <div className="text-[11px] text-[--steel] mt-0.5">
                          {boq.boq_code}
                        </div>
                      </button>

                    </Td>

                    <Td className="px-4 py-3 text-[13px]">
                      {boq.client?.name ??
                        '—'}
                    </Td>

                    <Td className="px-4 py-3 text-[13px]">
                      {boq.opportunity?.name ??
                        '—'}
                    </Td>

                    <Td className="px-4 py-3 text-[13px]">
                      R{boq.revision ?? 1}
                    </Td>

                    <Td className="px-4 py-3 text-[13px]">
                      {boq.items_count ??
                        boq.items?.length ??
                        0}
                    </Td>

                    <Td className="px-4 py-3 text-[13px] font-medium">
                      {formatCurrency(
                        boq.total_amount
                      )}
                    </Td>

                    <Td className="px-4 py-3">

                      <Badge
                        tone={statusTone(
                          boq.status
                        )}
                      >
                        {boq.status}
                      </Badge>

                    </Td>

                    <Td className="px-4 py-3">

                      <div className="flex items-center gap-3">

                        <button
                          className="text-[--navy] text-[13px] hover:underline"
                          onClick={() =>
                            navigate(
                              `/boqs/${boq.id}`
                            )
                          }
                        >
                          View
                        </button>

                        <button
                          className="text-[--navy] text-[13px] hover:underline"
                          onClick={() =>
                            navigate(
                              `/boqs/${boq.id}/edit`
                            )
                          }
                        >
                          Edit
                        </button>

                        <button
                          className="text-[--rust] text-[13px] hover:underline"
                          onClick={() =>
                            handleDelete(boq)
                          }
                        >
                          Delete
                        </button>

                      </div>

                    </Td>

                  </Tr>

                ))}

              </Tbody>

            </Table>

          </div>
        )}

      </div>

    </div>
  );
}