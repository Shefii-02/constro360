import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '../../../../store';
import { setActiveTab } from '../store/leadUiSlice';
import { LEAD_TABS } from '../constants/leadTabs';

export function LeadTabs() {
  const dispatch = useDispatch();
  const activeTab = useSelector((s: RootState) => s.leadUi.activeTab);

  return (
    <div className="flex flex-wrap gap-1 border-b border-[--line] mb-4">
      {LEAD_TABS.map((tab) => (
        <button
          key={tab.key}
          onClick={() => dispatch(setActiveTab(tab.key))}
          className={`px-4 py-2 text-sm border-b-2 -mb-px transition-colors ${
            activeTab === tab.key
              ? 'border-[--ink] text-[--ink] font-medium'
              : 'border-transparent text-[--steel] hover:text-[--ink]'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}