import { useState, type ReactNode } from 'react';

export interface TabItem {
  key: string;
  label: string;
  content: ReactNode;
  /** Optional small counter/badge next to the label, e.g. a record count. */
  badge?: string | number;
}

interface TabsProps {
  tabs: TabItem[];
  /** Controlled active tab key — pass this + onChange to sync with a URL search param. */
  activeKey?: string;
  onChange?: (key: string) => void;
  /** Initial tab when uncontrolled. Defaults to the first tab. */
  defaultKey?: string;
}

/**
 * Tab bar + panel switcher, shared across every entity's detail screen
 * (Client, Project, Contractor, Vendor, ...) so tabbed layouts stay
 * consistent. Works controlled (pass activeKey/onChange — e.g. wired to a
 * TanStack Router search param for deep-linkable tabs) or uncontrolled.
 */
export function Tabs({ tabs, activeKey, onChange, defaultKey }: TabsProps) {
  const [internalKey, setInternalKey] = useState(defaultKey ?? tabs[0]?.key);
  const currentKey = activeKey ?? internalKey;

  function selectTab(key: string) {
    if (onChange) onChange(key);
    else setInternalKey(key);
  }

  const activeTab = tabs.find((t) => t.key === currentKey) ?? tabs[0];

  return (
    <div>
      <div role="tablist" className="flex items-center gap-1 border-b border-[--line] overflow-x-auto">
        {tabs.map((tab) => {
          const isActive = tab.key === currentKey;
          return (
            <button
              key={tab.key}
              role="tab"
              aria-selected={isActive}
              onClick={() => selectTab(tab.key)}
              className={`relative flex-shrink-0 px-4 py-2.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
                isActive ? 'text-[--ink]' : 'text-[--steel] hover:text-[--ink]'
              }`}
            >
              {tab.label}
              {tab.badge !== undefined && <span className="ml-1.5 text-[11px] font-mono text-[--steel]">{tab.badge}</span>}
              {isActive && <span className="absolute left-0 right-0 -bottom-px h-[2px] bg-[--amber]" />}
            </button>
          );
        })}
      </div>

      <div className="pt-5">{activeTab?.content}</div>
    </div>
  );
}