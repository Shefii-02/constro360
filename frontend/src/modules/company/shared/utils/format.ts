export const humanize = (s: string | null | undefined) => (s ? s.replace(/_/g, ' ') : '—');

/** Calendar date (YYYY-MM-DD) in India time — toISOString() would give the UTC date. */
export const isoDate = (d: Date = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

export const today = () => isoDate();

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
export const formatMoney = (n: number | null | undefined) => (n === null || n === undefined ? '—' : inr.format(n));

const qty = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 3 });
export const formatQty = (n: number | null | undefined) => (n === null || n === undefined ? '—' : qty.format(n));
