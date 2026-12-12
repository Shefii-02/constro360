import { useEffect, useMemo, useState } from 'react';
import {
  useCreateEstimateMutation,
  useListBoqItemsQuery,
} from '../api/estimationApi';
import type { Estimate, EstimateItem } from '../types/estimation.types';
import { boqItemToEstimateItem, calculateEstimateTotals } from '../utils/estimateCalculations';

import { isoDate } from '../../shared/utils/format';
interface Props {
  opportunityId: number;
  boqId: number;
  estimate?: Estimate;
  onSaved: () => void;
}

const input = 'w-full rounded-lg border border-[--line] px-3 py-2 text-sm';

export function EstimateBuilder({ opportunityId, boqId, estimate, onSaved }: Props) {
  const { data: boqItems } = useListBoqItemsQuery(boqId);
  const [createEstimate, { isLoading }] = useCreateEstimateMutation();

  const [items, setItems] = useState<EstimateItem[]>(
    estimate?.items ?? [],
  );

  const [overhead, setOverhead] = useState('4');
  const [contingency, setContingency] = useState('2.5');
  const [profit, setProfit] = useState('8');
  const [discount, setDiscount] = useState('0');
  const [tax, setTax] = useState('0');

  useEffect(() => {
    if (!estimate && boqItems?.data) {
      setItems(boqItems.data.map(boqItemToEstimateItem));
    }
  }, [boqItems, estimate]);

  const totals = useMemo(
    () =>
      calculateEstimateTotals(
        items,
        Number(overhead),
        Number(contingency),
        Number(profit),
        Number(discount),
        Number(tax),
      ),
    [items, overhead, contingency, profit, discount, tax],
  );

  function updateItem(index: number, patch: Partial<EstimateItem>) {
    setItems((current) =>
      current.map((item, i) =>
        i === index
          ? {
              ...item,
              ...patch,
              amount: Number(patch.quantity ?? item.quantity) * Number(patch.rate ?? item.rate),
            }
          : item,
      ),
    );
  }

  async function save() {
    const payload: Partial<Estimate> = {
      opportunity_id: opportunityId,
      boq_id: boqId,
      estimate_date: isoDate(),
      subtotal: totals.subtotal,
      overhead_amount: totals.overhead,
      contingency_amount: totals.contingency,
      profit_amount: totals.profit,
      discount_amount: totals.discount,
      tax_amount: totals.tax,
      total_amount: totals.total,
      status: 'pending_approval',
      items,
    };

    await createEstimate(payload).unwrap();
    onSaved();
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold">Estimate</h2>
        <p className="text-sm text-[--steel]">
          Estimate is generated from the approved BOQ. Internal costing stays here.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-[--paper]">
              <th className="p-3 text-left">Description</th>
              <th className="p-3">Type</th>
              <th className="p-3 text-right">Qty</th>
              <th className="p-3">Unit</th>
              <th className="p-3 text-right">Rate</th>
              <th className="p-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <tr key={`${item.boq_item_id}-${index}`} className="border-b">
                <td className="p-3">{item.description}</td>
                <td className="p-3 capitalize">{item.item_type}</td>
                <td className="p-3">
                  <input
                    className={`${input} w-28 text-right`}
                    type="number"
                    value={item.quantity}
                    onChange={(e) => updateItem(index, { quantity: Number(e.target.value) })}
                  />
                </td>
                <td className="p-3 text-center">{item.unit}</td>
                <td className="p-3">
                  <input
                    className={`${input} w-32 text-right`}
                    type="number"
                    value={item.rate}
                    onChange={(e) => updateItem(index, { rate: Number(e.target.value) })}
                  />
                </td>
                <td className="p-3 text-right font-medium">
                  ₹{item.amount.toLocaleString('en-IN')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-5 gap-3">
        <PercentField label="Overhead %" value={overhead} setValue={setOverhead} />
        <PercentField label="Contingency %" value={contingency} setValue={setContingency} />
        <PercentField label="Profit %" value={profit} setValue={setProfit} />
        <PercentField label="Discount" value={discount} setValue={setDiscount} />
        <PercentField label="Tax %" value={tax} setValue={setTax} />
      </div>

      <div className="ml-auto max-w-md rounded-xl border p-5">
        <Row label="Subtotal" value={totals.subtotal} />
        <Row label="Overhead" value={totals.overhead} />
        <Row label="Contingency" value={totals.contingency} />
        <Row label="Profit" value={totals.profit} />
        <Row label="Discount" value={-totals.discount} />
        <Row label="Tax" value={totals.tax} />
        <div className="my-3 border-t" />
        <Row label="Quotation / Proposal Value" value={totals.total} strong />
      </div>

      <div className="flex justify-end">
        <button
          onClick={save}
          disabled={isLoading || items.length === 0}
          className="rounded-lg bg-[--navy] px-5 py-2.5 text-white disabled:opacity-50"
        >
          {isLoading ? 'Saving...' : 'Save & Submit Estimate for Approval'}
        </button>
      </div>
    </div>
  );
}

function PercentField({
  label,
  value,
  setValue,
}: {
  label: string;
  value: string;
  setValue: (value: string) => void;
}) {
  return (
    <label className="text-sm">
      {label}
      <input
        className={input}
        type="number"
        min="0"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
    </label>
  );
}

function Row({
  label,
  value,
  strong,
}: {
  label: string;
  value: number;
  strong?: boolean;
}) {
  return (
    <div className={`flex justify-between py-1 ${strong ? 'text-lg font-bold' : ''}`}>
      <span>{label}</span>
      <span>₹{value.toLocaleString('en-IN')}</span>
    </div>
  );
}
