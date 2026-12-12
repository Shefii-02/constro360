import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import type { RootState } from '../../../../store';
import { useGetExecutiveOverviewQuery } from '../api/executiveBiApi';
import { FinanceTab, OperationsTab, OverviewTab, RiskTab, SalesProcurementTab } from '../components/ExecutiveTabs';
import { ErrorState, LoadingState, NotAvailableState, PageHeader, Select } from '../../shared/components/ui';
import { ProjectSelect } from '../../shared/components/ProjectSelect';

type Tab = 'overview' | 'finance' | 'operations' | 'sales' | 'risk';

const TABS: { key: Tab; label: string }[] = [
  { key: 'overview', label: 'CEO overview' },
  { key: 'finance', label: 'CFO · Finance' },
  { key: 'operations', label: 'Operations' },
  { key: 'sales', label: 'Sales & procurement' },
  { key: 'risk', label: 'Risk & AI alerts' },
];

/**
 * `ceo` is the headline one-pager (/dashboard/ceo); `full` is the Executive BI
 * workspace (/executive) with the CFO / operations / sales / risk drill-downs.
 */
export function ExecutiveDashboardPage({ mode = 'full' }: { mode?: 'ceo' | 'full' }) {
  const isCeo = mode === 'ceo';
  const enabled = useSelector((s: RootState) => s.featureAccess.modules['EXECUTIVE_BI'] === true);
  const [tab, setTab] = useState<Tab>('overview');
  const [projectId, setProjectId] = useState<number>();
  const [months, setMonths] = useState(12);
  const { data, isLoading, isError, isFetching, refetch } = useGetExecutiveOverviewQuery({ project_id: projectId, months });

  if (!enabled) return <NotAvailableState feature="Executive BI" />;

  return (
    <div className="p-6 lg:p-8 space-y-5">
      <PageHeader
        title={isCeo ? 'CEO Dashboard' : 'Executive BI'}
        subtitle={data ? `Company-wide rollup · updated ${new Date(data.data.generated_at).toLocaleTimeString()}` : 'Company-wide rollup across every site.'}
        action={(
          <div className="flex items-center gap-2">
            <div className="w-64"><ProjectSelect allowAll value={projectId} onChange={setProjectId} /></div>
            <Select value={months} onChange={(e) => setMonths(Number(e.target.value))}>
              <option value={6}>Last 6 months</option>
              <option value={12}>Last 12 months</option>
              <option value={24}>Last 24 months</option>
            </Select>
            <button onClick={() => refetch()} className="text-xs text-[--steel] hover:text-[--ink] px-2">{isFetching ? 'Refreshing…' : 'Refresh'}</button>
          </div>
        )}
      />
      {isCeo ? (
        <div className="text-sm text-[--steel]">
          Headline view. <Link to="/executive" className="text-[--navy] hover:underline">Open Executive BI</Link> for finance, operations, sales and risk detail.
        </div>
      ) : (
      <div className="flex gap-1 border-b border-[--line] overflow-x-auto">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`px-4 py-2 text-sm whitespace-nowrap border-b-2 -mb-px transition-colors ${tab === t.key ? 'border-[--navy] text-[--navy] font-medium' : 'border-transparent text-[--steel] hover:text-[--ink]'}`}>
            {t.label}
          </button>
        ))}
      </div>
      )}
      {isLoading ? <LoadingState /> : isError || !data ? <ErrorState message="Could not load the executive dashboard." /> : (
        <>
          {(isCeo || tab === 'overview') && <OverviewTab d={data.data} />}
          {!isCeo && tab === 'finance' && <FinanceTab d={data.data} />}
          {!isCeo && tab === 'operations' && <OperationsTab d={data.data} />}
          {!isCeo && tab === 'sales' && <SalesProcurementTab d={data.data} />}
          {!isCeo && tab === 'risk' && <RiskTab d={data.data} />}
        </>
      )}
    </div>
  );
}
