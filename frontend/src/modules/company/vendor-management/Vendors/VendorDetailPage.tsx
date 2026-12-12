import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useGetVendorQuery } from './vendorApi';
import { useGetVendorCategoryQuery } from '../Categories/vendorCategoryApi';
import VendorOverviewTab from './VendorOverviewTab';
import VendorAgreementsTab from '../Agreement/VendorAgreementsTab';
import VendorDocumentsTab from '../Documents/VendorDocumentsTab';
import VendorMaterialRatesTab from '../VendorMaterialRatesTab';
import VendorScorecardsTab from '../VendorScorecardsTab';

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'agreements', label: 'Agreements' },
  { key: 'documents', label: 'Documents' },
  { key: 'rates', label: 'Material rates' },
  { key: 'scorecards', label: 'Scorecards' },
] as const;

type TabKey = (typeof TABS)[number]['key'];

export default function VendorDetailPage() {
  const { id } = useParams<{ id: string }>();
  const vendorId = Number(id);
  const [activeTab, setActiveTab] = useState<TabKey>('overview');

  const { data: vendor, isLoading, isError, refetch } = useGetVendorQuery(vendorId);
  const { data: category } = useGetVendorCategoryQuery(vendor?.category_id as number, {
    skip: !vendor,
  });

  if (isLoading) {
    return <div className="mx-auto max-w-4xl px-4 py-8 text-slate-500">Loading vendor…</div>;
  }

  if (isError || !vendor) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 text-red-600">
        Couldn&apos;t load this vendor.{' '}
        <button onClick={() => refetch()} className="underline">
          Retry
        </button>
      </div>
    );
  }

  const statusBadge =
    vendor.status === 'active'
      ? 'bg-green-100 text-green-700'
      : vendor.status === 'blacklisted'
      ? 'bg-red-100 text-red-700'
      : 'bg-slate-100 text-slate-600';

  return (
    <div className="mx-auto p-8">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <Link to="/vendors/vendors" className="text-xs text-slate-400 hover:underline">
            ← All vendors
          </Link>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="text-2xl font-semibold text-slate-900">{vendor.name}</h1>
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusBadge}`}>
              {vendor.status}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {vendor.code} · {category?.name ?? `Category #${vendor.category_id}`}
          </p>
        </div>
      </div>

      <div className="mb-6 border-b border-slate-200">
        <nav className="-mb-px flex gap-6">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`border-b-2 px-1 pb-3 text-sm font-medium ${
                activeTab === tab.key
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {activeTab === 'overview' && <VendorOverviewTab vendor={vendor} category={category} />}
      {activeTab === 'agreements' && <VendorAgreementsTab vendorId={vendor.id} />}
      {activeTab === 'documents' && <VendorDocumentsTab vendorId={vendor.id} />}
      {activeTab === 'rates' && <VendorMaterialRatesTab vendorId={vendor.id} />}
      {activeTab === 'scorecards' && <VendorScorecardsTab vendorId={vendor.id} />}
    </div>
  );
}
