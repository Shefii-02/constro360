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
  useGetEstimationDashboardQuery,
} from '../api/estimationApi';

import type {
  BoqStatus,
} from '../types/estimation.types';

function currency(
  value?: number | null
) {
  if (value == null) return '₹0';

  return `₹${Number(value).toLocaleString(
    'en-IN',
    {
      maximumFractionDigits: 2,
    }
  )}`;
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

export function EstimationDashboardPage() {

  const navigate = useNavigate();

  const {
    data,
    isLoading,
  } =
    useGetEstimationDashboardQuery();

  if (isLoading) {
    return (
      <div className="p-6 lg:p-8 text-sm text-[--steel]">
        Loading estimation dashboard…
      </div>
    );
  }

  const summary =
    data?.summary;

  const recentBoqs =
    data?.recent_boqs ?? [];

  return (
    <div className="p-6 lg:p-8 space-y-6">

      <PageHeader
        title="Estimation Dashboard"
        subtitle="BOQ preparation, cost estimation and proposal readiness."
        action={
          <div className="flex gap-2">

            <Button
              variant="secondary"
              onClick={() =>
                navigate('/boqs')
              }
            >
              BOQs
            </Button>

            <Button
              variant="primary"
              onClick={() =>
                navigate('/boqs/new')
              }
            >
              Create BOQ
            </Button>

          </div>
        }
      />


      {/* ---------------------------------------------------
          SUMMARY
      --------------------------------------------------- */}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

        <MetricCard
          label="Total BOQs"
          value={
            summary?.total_boqs ?? 0
          }
          onClick={() =>
            navigate('/boqs')
          }
        />

        <MetricCard
          label="Approved BOQs"
          value={
            summary?.approved_boqs ?? 0
          }
          onClick={() =>
            navigate(
              '/boqs?status=approved'
            )
          }
        />

        <MetricCard
          label="Total Estimates"
          value={
            summary?.total_estimates ?? 0
          }
          onClick={() =>
            navigate('/estimates')
          }
        />

        <MetricCard
          label="Approved Estimates"
          value={
            summary?.approved_estimates ??
            0
          }
          onClick={() =>
            navigate(
              '/estimates?status=approved'
            )
          }
        />

      </div>


      {/* ---------------------------------------------------
          COST SUMMARY
      --------------------------------------------------- */}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        <AmountCard
          label="Total BOQ Cost"
          value={
            summary?.total_boq_value ?? 0
          }
        />

        <AmountCard
          label="Total Estimate Value"
          value={
            summary?.total_estimate_value ??
              0
          }
        />

        <AmountCard
          label="Approved Estimate Value"
          value={
            summary?.approved_estimate_value ??
              0
          }
        />

      </div>


      {/* ---------------------------------------------------
          WORKFLOW
      --------------------------------------------------- */}

      <div className="bg-white border border-[--line] rounded-xl p-5">

        <h2 className="text-[15px] font-semibold text-[--ink]">
          Estimation Workflow
        </h2>

        <p className="text-[12px] text-[--steel] mt-1">
          Current progress from BOQ preparation
          to proposal readiness.
        </p>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-4 gap-3">

          <WorkflowCard
            number="01"
            title="BOQ Preparation"
            description="Prepare item-wise material, labour and equipment quantities."
            onClick={() =>
              navigate('/boqs')
            }
          />

          <WorkflowCard
            number="02"
            title="BOQ Approval"
            description="Review quantities and rates before estimation."
            onClick={() =>
              navigate(
                '/boqs?status=review'
              )
            }
          />

          <WorkflowCard
            number="03"
            title="Cost Estimation"
            description="Calculate direct cost, overhead and expected profit."
            onClick={() =>
              navigate('/estimates')
            }
          />

          <WorkflowCard
            number="04"
            title="Proposal"
            description="Convert approved estimate into client proposal."
            onClick={() =>
              navigate('/proposals')
            }
          />

        </div>

      </div>


      {/* ---------------------------------------------------
          RECENT BOQS
      --------------------------------------------------- */}

      <div className="bg-white border border-[--line] rounded-xl overflow-hidden">

        <div className="p-5 flex items-center justify-between">

          <div>

            <h2 className="text-[15px] font-semibold text-[--ink]">
              Recent BOQs
            </h2>

            <p className="text-[12px] text-[--steel] mt-1">
              Latest BOQ preparation activity.
            </p>

          </div>

          <button
            className="text-[13px] text-[--navy] hover:underline"
            onClick={() =>
              navigate('/boqs')
            }
          >
            View all
          </button>

        </div>


        {!recentBoqs.length ? (
          <div className="p-6">
            <EmptyState
              title="No BOQs yet."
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
                    Revision
                  </Th>

                  <Th className="px-4 py-3">
                    Amount
                  </Th>

                  <Th className="px-4 py-3">
                    Status
                  </Th>

                  <Th className="px-4 py-3">
                    Action
                  </Th>

                </Tr>

              </Thead>

              <Tbody>

                {recentBoqs.map(
                  (boq) => (

                    <Tr
                      key={boq.id}
                      className="border-b border-[--line]"
                    >

                      <Td className="px-4 py-3">

                        <div className="text-[13px] font-medium text-[--ink]">
                          {boq.name}
                        </div>

                        <div className="text-[11px] text-[--steel]">
                          {boq.boq_code}
                        </div>

                      </Td>

                      <Td className="px-4 py-3 text-[13px]">
                        {boq.client?.name ??
                          '—'}
                      </Td>

                      <Td className="px-4 py-3 text-[13px]">
                        R{boq.revision ?? 1}
                      </Td>

                      <Td className="px-4 py-3 text-[13px] font-medium">
                        {currency(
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

                        <button
                          className="text-[13px] text-[--navy] hover:underline"
                          onClick={() =>
                            navigate(
                              `/boqs/${boq.id}`
                            )
                          }
                        >
                          View
                        </button>

                      </Td>

                    </Tr>

                  )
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
|--------------------------------------------------------------------------
| Components
|--------------------------------------------------------------------------
*/

function MetricCard({
  label,
  value,
  onClick,
}: {
  label: string;
  value: number;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="bg-white border border-[--line] rounded-xl p-5 text-left hover:border-[--navy] transition-colors"
    >

      <div className="text-[12px] text-[--steel]">
        {label}
      </div>

      <div className="mt-2 text-[26px] font-semibold text-[--ink]">
        {value}
      </div>

    </button>
  );
}


function AmountCard({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="bg-white border border-[--line] rounded-xl p-5">

      <div className="text-[12px] text-[--steel]">
        {label}
      </div>

      <div className="mt-2 text-[20px] font-semibold text-[--ink]">
        {currency(value)}
      </div>

    </div>
  );
}


function WorkflowCard({
  number,
  title,
  description,
  onClick,
}: {
  number: string;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="border border-[--line] rounded-xl p-4 text-left hover:border-[--navy] transition-colors"
    >

      <div className="text-[11px] font-semibold text-[--navy]">
        {number}
      </div>

      <div className="mt-2 text-[14px] font-semibold text-[--ink]">
        {title}
      </div>

      <div className="mt-1 text-[12px] text-[--steel] leading-5">
        {description}
      </div>

    </button>
  );
}