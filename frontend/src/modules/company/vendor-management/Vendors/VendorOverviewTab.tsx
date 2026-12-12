import { Link } from 'react-router-dom';
import type { Vendor } from './vendorApi';
import type { VendorCategory } from '../Categories/vendorCategoryApi';

export default function VendorOverviewTab({
  vendor,
  category,
}: {
  vendor: Vendor;
  category?: VendorCategory;
}) {
  return (
    <div>
      <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
        <Row label="Category" value={category?.name ?? `#${vendor.category_id}`} />
        <Row label="Contact person" value={vendor.contact_person ?? '—'} />
        <Row label="Email" value={vendor.email ?? '—'} />
        <Row label="Phone" value={vendor.phone ?? '—'} />
        <Row label="Alternate phone" value={vendor.alternate_phone ?? '—'} />
        <Row label="GSTIN" value={vendor.gstin ?? '—'} />
        <Row label="Tax number" value={vendor.tax_number ?? '—'} />
        <Row label="Address" value={vendor.address ?? '—'} />
        <Row label="Notes" value={vendor.notes ?? '—'} />
        <Row
          label="Onboarded on"
          value={vendor.onboarded_at ? new Date(vendor.onboarded_at).toLocaleDateString() : '—'}
        />
        <Row label="Created" value={new Date(vendor.created_at).toLocaleString()} />
        <Row label="Last updated" value={new Date(vendor.updated_at).toLocaleString()} />
      </dl>

      <div className="mt-4 flex justify-end">
        <Link
          to={`/vendors/vendors/${vendor.id}/edit`}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          Edit vendor details
        </Link>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-3 gap-4 px-4 py-3">
      <dt className="text-sm font-medium text-slate-500">{label}</dt>
      <dd className="col-span-2 text-sm text-slate-800 whitespace-pre-wrap">{value}</dd>
    </div>
  );
}
