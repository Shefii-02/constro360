import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import {
  Badge,
  Button,
  PageHeader,
} from '../../shared/components/ui';

import {
  useCreateEstimateMutation,
  useGetEstimateQuery,
  useGetBoqQuery,
  useUpdateEstimateMutation,
} from '../api/estimationApi';

function currency(value: number) {
  return `₹${value.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function EstimatePage() {
  const { boqId, estimateId } =
    useParams<{
      boqId?: string;
      estimateId?: string;
    }>();

  const navigate = useNavigate();

  const estimateNumericId =
    Number(estimateId);

  const isEdit =
    Boolean(estimateId) &&
    !Number.isNaN(estimateNumericId);

  const {
    data: existingEstimate,
    isLoading: estimateLoading,
  } = useGetEstimateQuery(
    estimateNumericId,
    {
      skip: !isEdit,
    }
  );

  // Opened directly (/estimates/:id) there is no :boqId in the URL, so take it from the estimate.
  const boqNumericId = Number(boqId ?? existingEstimate?.boq_id);

  const {
    data: boq,
    isLoading: boqLoading,
  } = useGetBoqQuery(boqNumericId, {
    skip: Number.isNaN(boqNumericId) || !boqNumericId,
  });

  const [
    createEstimate,
    {
      isLoading: creating,
    },
  ] = useCreateEstimateMutation();

  const [
    updateEstimate,
    {
      isLoading: updating,
    },
  ] = useUpdateEstimateMutation();

  const [name, setName] =
    useState(
      existingEstimate?.name ??
        `Estimate - ${
          boq?.name ?? ''
        }`
    );

  const [materialCost, setMaterialCost] =
    useState(
      String(
        existingEstimate?.material_cost ??
          0
      )
    );

  const [labourCost, setLabourCost] =
    useState(
      String(
        existingEstimate?.labour_cost ??
          0
      )
    );

  const [equipmentCost, setEquipmentCost] =
    useState(
      String(
        existingEstimate?.equipment_cost ??
          0
      )
    );

  const [subcontractorCost, setSubcontractorCost] =
    useState(
      String(
        existingEstimate?.subcontractor_cost ??
          0
      )
    );

  // Overhead, contingency and profit can be typed as a % of the cost they apply to, or as a rupee amount.
  type Mode = 'percent' | 'amount';
  const [otherCost, setOtherCost] = useState(String(existingEstimate?.other_cost ?? 0));
  const [overhead, setOverhead] = useState(String(existingEstimate?.overhead_amount ?? existingEstimate?.overhead ?? 0));
  const [overheadMode, setOverheadMode] = useState<Mode>(existingEstimate ? 'amount' : 'percent');
  const [contingency, setContingency] = useState(String(existingEstimate?.contingency_amount ?? 0));
  const [contingencyMode, setContingencyMode] = useState<Mode>(existingEstimate ? 'amount' : 'percent');
  const [profit, setProfit] = useState(String(existingEstimate?.profit_amount ?? existingEstimate?.profit ?? 0));
  const [profitMode, setProfitMode] = useState<Mode>(existingEstimate ? 'amount' : 'percent');

  const [notes, setNotes] =
    useState(
      existingEstimate?.notes ?? ''
    );

  const [error, setError] =
    useState<string | null>(null);

  const saving =
    creating || updating;

  // An estimate opened directly loads after the first render, so fill the form once it arrives.
  useEffect(() => {
    if (!existingEstimate) return;
    setName(existingEstimate.name ?? existingEstimate.estimate_number ?? '');
    setMaterialCost(String(existingEstimate.material_cost ?? 0));
    setLabourCost(String(existingEstimate.labour_cost ?? 0));
    setEquipmentCost(String(existingEstimate.equipment_cost ?? 0));
    setSubcontractorCost(String(existingEstimate.subcontractor_cost ?? 0));
    setOtherCost(String(existingEstimate.other_cost ?? 0));
    setOverhead(String(existingEstimate.overhead_amount ?? 0));
    setContingency(String(existingEstimate.contingency_amount ?? 0));
    setProfit(String(existingEstimate.profit_amount ?? 0));
    setOverheadMode('amount');
    setContingencyMode('amount');
    setProfitMode('amount');
    setNotes(existingEstimate.notes ?? '');
  }, [existingEstimate]);

  // A new estimate starts from the BOQ's cost summary instead of zeros.
  useEffect(() => {
    if (isEdit || !boq) return;
    setName((n) => (n && n !== 'Estimate - ' ? n : `Estimate - ${boq.title ?? boq.name ?? boq.boq_code}`));
    setMaterialCost(String(boq.estimated_material_cost ?? 0));
    setLabourCost(String(boq.estimated_labour_cost ?? 0));
    setEquipmentCost(String(boq.estimated_equipment_cost ?? 0));
    setSubcontractorCost(String(boq.estimated_subcontract_cost ?? 0));
    setOtherCost(String(boq.estimated_other_cost ?? 0));
  }, [boq, isEdit]);

  const totals = useMemo(() => {

    const material =
      Number(materialCost) || 0;

    const labour =
      Number(labourCost) || 0;

    const equipment =
      Number(equipmentCost) || 0;

    const subcontractor =
      Number(subcontractorCost) || 0;

    const other = Number(otherCost) || 0;

    const directCost = material + labour + equipment + subcontractor + other;

    // Percentages apply to direct cost; profit applies to everything before it.
    const amountOf = (value: string, mode: Mode, base: number) =>
      Math.round(((mode === 'percent' ? (base * (Number(value) || 0)) / 100 : Number(value) || 0)) * 100) / 100;

    const overheadAmount = amountOf(overhead, overheadMode, directCost);
    const contingencyAmount = amountOf(contingency, contingencyMode, directCost);
    const profitAmount = amountOf(profit, profitMode, directCost + overheadAmount + contingencyAmount);

    const finalAmount = directCost + overheadAmount + contingencyAmount + profitAmount;

    return {
      material,
      labour,
      equipment,
      subcontractor,
      other,
      overhead: overheadAmount,
      contingency: contingencyAmount,
      profit: profitAmount,
      directCost,
      finalAmount,
    };

  }, [
    materialCost,
    labourCost,
    equipmentCost,
    subcontractorCost,
    otherCost,
    overhead,
    overheadMode,
    contingency,
    contingencyMode,
    profit,
    profitMode,
  ]);

  async function handleSubmit(
    e: FormEvent
  ) {
    e.preventDefault();

    setError(null);

    if (!boq) {
      setError(
        'BOQ information is missing.'
      );

      return;
    }

    if (boq.status !== 'approved') {
      setError(
        'Only an approved BOQ can be used to create an estimate.'
      );

      return;
    }

    const payload = {
      boq_id: boq.id,
      name,

      material_cost:
        totals.material,

      labour_cost:
        totals.labour,

      equipment_cost:
        totals.equipment,

      subcontractor_cost:
        totals.subcontractor,

      other_cost: totals.other,

      overhead_amount: totals.overhead,

      contingency_amount: totals.contingency,

      profit_amount: totals.profit,

      total_cost: totals.directCost + totals.overhead + totals.contingency,

      total_amount: totals.finalAmount,

      notes,
    };

    try {

      if (isEdit) {

        await updateEstimate({
          id: estimateNumericId,
          data: payload,
        }).unwrap();

      } else {

        const response =
          await createEstimate(
            payload
          ).unwrap();

        navigate(
          `/estimates/${response.id}`
        );

        return;
      }

      navigate(
        `/estimates/${estimateNumericId}`
      );

    } catch {
      setError(
        'Could not save the estimate. Please check the entered values.'
      );
    }
  }

  if (boqLoading || estimateLoading) {
    return (
      <div className="p-6 lg:p-8 text-sm text-[--steel]">
        Loading estimate…
      </div>
    );
  }

  if (!boq) {
    return (
      <div className="p-6 lg:p-8 text-sm text-[--rust]">
        BOQ not found.
      </div>
    );
  }

  if (
    !isEdit &&
    boq.status !== 'approved'
  ) {
    return (
      <div className="p-6 lg:p-8 space-y-5">

        <PageHeader
          title="Create Estimate"
          subtitle={boq.name}
        />

        <div className="bg-white border border-[--line] rounded-xl p-6">

          <Badge tone="rust">
            BOQ Not Approved
          </Badge>

          <p className="mt-3 text-sm text-[--steel]">
            This BOQ must be approved before
            an estimate can be created.
          </p>

          <div className="mt-4">
            <Button
              variant="secondary"
              onClick={() =>
                navigate(
                  `/boqs/${boq.id}`
                )
              }
            >
              View BOQ
            </Button>
          </div>

        </div>

      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 space-y-6">

      <PageHeader
        title={
          isEdit
            ? 'Edit Estimate'
            : 'Create Estimate'
        }
        subtitle={`${boq.name} · ${boq.boq_code}`}
        action={
          <Button
            variant="secondary"
            onClick={() =>
              navigate(-1)
            }
          >
            Back
          </Button>
        }
      />

      <form
        onSubmit={handleSubmit}
        className="space-y-6"
      >

        {/* BOQ INFORMATION */}

        <div className="bg-white border border-[--line] rounded-xl p-5">

          <h2 className="text-[15px] font-semibold text-[--ink] mb-4">
            BOQ Information
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

            <Info
              label="BOQ"
              value={boq.name}
            />

            <Info
              label="BOQ Code"
              value={boq.boq_code}
            />

            <Info
              label="Revision"
              value={`R${boq.revision ?? 1}`}
            />

          </div>

        </div>


        {/* ESTIMATE DETAILS */}

        <div className="bg-white border border-[--line] rounded-xl p-5">

          <h2 className="text-[15px] font-semibold text-[--ink] mb-4">
            Estimate Details
          </h2>

          <div className="space-y-4">

            <Field
              label="Estimate Name"
              value={name}
              onChange={setName}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

              <MoneyField
                label="Material Cost"
                value={materialCost}
                onChange={
                  setMaterialCost
                }
              />

              <MoneyField
                label="Labour Cost"
                value={labourCost}
                onChange={
                  setLabourCost
                }
              />

              <MoneyField
                label="Equipment Cost"
                value={equipmentCost}
                onChange={
                  setEquipmentCost
                }
              />

              <MoneyField
                label="Subcontractor Cost"
                value={subcontractorCost}
                onChange={
                  setSubcontractorCost
                }
              />

              <MoneyField
                label="Other Cost"
                value={otherCost}
                onChange={setOtherCost}
              />

              <AdjustField label="Overhead" value={overhead} mode={overheadMode} onValue={setOverhead} onMode={setOverheadMode} amount={totals.overhead} />

              <AdjustField label="Contingency" value={contingency} mode={contingencyMode} onValue={setContingency} onMode={setContingencyMode} amount={totals.contingency} />

              <AdjustField label="Profit" value={profit} mode={profitMode} onValue={setProfit} onMode={setProfitMode} amount={totals.profit} />

            </div>

            <div>

              <label className="block text-[12px] text-[--steel] mb-1.5">
                Notes
              </label>

              <textarea
                value={notes}
                onChange={(e) =>
                  setNotes(e.target.value)
                }
                rows={4}
                className="w-full border border-[--line] rounded-lg px-3 py-2 text-sm resize-none"
              />

            </div>

          </div>

        </div>


        {/* COST SUMMARY */}

        <div className="bg-white border border-[--line] rounded-xl p-5">

          <h2 className="text-[15px] font-semibold text-[--ink] mb-4">
            Cost Summary
          </h2>

          <div className="space-y-3">

            <SummaryRow
              label="Material"
              value={totals.material}
            />

            <SummaryRow
              label="Labour"
              value={totals.labour}
            />

            <SummaryRow
              label="Equipment"
              value={totals.equipment}
            />

            <SummaryRow
              label="Subcontractor"
              value={totals.subcontractor}
            />

            <SummaryRow
              label="Other"
              value={totals.other}
            />

            <div className="border-t border-[--line] pt-3">

              <SummaryRow
                label="Direct Cost"
                value={totals.directCost}
                strong
              />

            </div>

            <SummaryRow
              label="Overhead"
              value={totals.overhead}
            />

            <SummaryRow
              label="Contingency"
              value={totals.contingency}
            />

            <SummaryRow
              label="Profit"
              value={totals.profit}
            />

            <div className="border-t-2 border-[--line] pt-4">

              <SummaryRow
                label="Final Estimate"
                value={totals.finalAmount}
                strong
                large
              />

            </div>

          </div>

        </div>


        {/* ACTION */}

        {error && (
          <div className="text-sm text-[--rust]">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2">

          <Button
            variant="secondary"
            type="button"
            onClick={() =>
              navigate(-1)
            }
            disabled={saving}
          >
            Cancel
          </Button>

          <Button
            variant="primary"
            type="submit"
            disabled={saving}
          >
            {saving
              ? 'Saving…'
              : isEdit
                ? 'Save Estimate'
                : 'Create Estimate'}
          </Button>

        </div>

      </form>

    </div>
  );
}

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

      <div className="text-[13px] text-[--ink] mt-1">
        {value}
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className="block text-[12px] text-[--steel] mb-1.5">
        {label}
      </label>

      <input
        required
        value={value}
        onChange={(e) =>
          onChange(e.target.value)
        }
        className="w-full border border-[--line] rounded-lg px-3 py-2 text-sm"
      />
    </div>
  );
}

function MoneyField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className="block text-[12px] text-[--steel] mb-1.5">
        {label}
      </label>

      <input
        type="number"
        min="0"
        step="0.01"
        value={value}
        onChange={(e) =>
          onChange(e.target.value)
        }
        className="w-full border border-[--line] rounded-lg px-3 py-2 text-sm"
      />
    </div>
  );
}

function SummaryRow({
  label,
  value,
  strong = false,
  large = false,
}: {
  label: string;
  value: number;
  strong?: boolean;
  large?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">

      <span
        className={
          strong
            ? 'text-[13px] font-semibold text-[--ink]'
            : 'text-[13px] text-[--steel]'
        }
      >
        {label}
      </span>

      <span
        className={
          large
            ? 'text-[20px] font-semibold text-[--ink]'
            : strong
              ? 'text-[15px] font-semibold text-[--ink]'
              : 'text-[13px] text-[--ink]'
        }
      >
        {currency(value)}
      </span>

    </div>
  );
}

function AdjustField({
  label,
  value,
  mode,
  onValue,
  onMode,
  amount,
}: {
  label: string;
  value: string;
  mode: 'percent' | 'amount';
  onValue: (v: string) => void;
  onMode: (m: 'percent' | 'amount') => void;
  amount: number;
}) {
  const id = `adj-${label.toLowerCase()}`;
  return (
    <div>
      <label htmlFor={id} className="block text-[12px] text-[--steel] mb-1.5">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          type="number"
          min={0}
          step="any"
          value={value}
          onChange={(e) => onValue(e.target.value)}
          className="w-full border border-[--line] rounded-lg px-3 py-2 text-sm"
        />
        <div className="inline-flex rounded-lg border border-[--line] overflow-hidden text-sm shrink-0" role="group" aria-label={`${label} unit`}>
          {(['percent', 'amount'] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => onMode(m)}
              className={`px-3 ${mode === m ? 'bg-[--navy] text-white' : 'bg-white text-[--ink]'}`}
            >
              {m === 'percent' ? '%' : '₹'}
            </button>
          ))}
        </div>
      </div>
      {mode === 'percent' && (
        <p className="text-[11px] text-[--steel] mt-1">= ₹{amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
      )}
    </div>
  );
}
