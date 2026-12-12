import type { BoqItem, EstimateItem } from '../types/estimation.types';

export function boqItemToEstimateItem(item: BoqItem): EstimateItem {
  return {
    boq_item_id: item.id,
    description: item.description,
    item_type: item.item_type,
    quantity: Number(item.quantity || 0),
    unit: item.unit,
    rate: Number(
      item.vendor_rate ??
      item.material_rate ??
      item.labour_rate ??
      item.equipment_rate ??
      0
    ),
    amount: Number(item.estimated_amount || 0),
    notes: item.notes ?? null,
  };
}

export function calculateItemAmount(quantity: number, rate: number) {
  return Number(quantity || 0) * Number(rate || 0);
}

export function calculateEstimateTotals(
  items: EstimateItem[],
  overheadPercent: number,
  contingencyPercent: number,
  profitPercent: number,
  discount: number,
  taxPercent: number,
) {
  const subtotal = items.reduce(
    (sum, item) => sum + calculateItemAmount(item.quantity, item.rate),
    0,
  );

  const overhead = subtotal * (overheadPercent / 100);
  const contingency = subtotal * (contingencyPercent / 100);
  const profitBase = subtotal + overhead + contingency;
  const profit = profitBase * (profitPercent / 100);

  const beforeDiscount = subtotal + overhead + contingency + profit;
  const taxable = Math.max(0, beforeDiscount - discount);
  const tax = taxable * (taxPercent / 100);
  const total = taxable + tax;

  return {
    subtotal,
    overhead,
    contingency,
    profit,
    discount,
    tax,
    total,
  };
}
