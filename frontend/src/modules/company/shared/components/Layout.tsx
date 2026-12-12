import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import ErrorBoundary from './ErrorBoundary';
import { startLabelLinking } from '../utils/linkLabels';
import { AssistantWidget } from '../../ai-assistant/AssistantWidget';
import { RoleSwitcher } from './RoleSwitcher';
import { clearActiveView, navVisible, useRoleView } from '../utils/roleView';

interface NavItem {
  to: string;
  label: string;
  /** Show only to these roles (Super Admin always sees everything). Omit for everyone. */
  roles?: string[];
}
interface NavSection {
  label: string;
  items: NavItem[];
}

const NAV: NavSection[] = [
  {
    label: 'Overview',
    items: [
      // "Dashboard" is resolved per view (see SidebarNav); role dashboards live in the header's View-as switcher.
      { to: '/', label: 'Dashboard' },
      { to: '/approvals', label: 'Approvals' },
      { to: '/documents', label: 'Documents' },
      { to: '/assistant', label: 'Talk to Agent' },
      { to: '/settings/ai', label: 'AI Settings', roles: ['CEO', 'HR Manager'] },
    ],
  },
  {
    label: 'People',
    items: [
      { to: '/branches', label: 'Branches', roles: ['CEO', 'HR Manager'] },
      { to: '/hr', label: 'HR & Staff' },
      { to: '/field', label: 'Field App (GPS)' },
    ],
  },
  {
    label: 'Sales',
    items: [
      { to: '/leads', label: 'CRM — Leads' },
      { to: '/clients', label: 'Clients' },
      { to: '/boqs', label: 'Estimation — BOQs' },
      { to: '/estimation/boq-item-masters', label: 'BOQ Item Master' },
    ],
  },
  {
    label: 'Materials',
    items: [
      { to: '/inventory/material-categories', label: 'Material Categories' },
      { to: '/inventory/materials', label: 'Materials' },
      { to: '/warehouses', label: 'Warehouses' },
    ],
  },
  {
    label: 'Labour',
    items: [
      { to: '/labour/skill-categories', label: 'Skill Categories' },
      { to: '/labour/labourers', label: 'Labourers' },
      { to: '/labour/labour-types', label: 'Labour Types' },
      { to: '/labour/labour-rates', label: 'Labour Rates' },
    ],
  },
  {
    label: 'Delivery',
    items: [
      { to: '/projects', label: 'Projects' },
      { to: '/contractors', label: 'Contractors' },
      { to: '/quality', label: 'Quality' },
      { to: '/safety', label: 'Safety' },
    ],
  },
  {
    label: 'Equipment',
    items: [
      { to: '/equipment/equipment', label: 'Equipment' },
      { to: '/equipment/equipment-rates', label: 'Equipment Rates' },
      { to: '/equipment/operations', label: 'Equipment Ops' },
    ],
  },
  {
    label: 'Supply chain',
    items: [
      { to: '/vendors/vendors', label: 'Vendors' },
      { to: '/procurement', label: 'Procurement' },
    ],
  },
  {
    label: 'Finance',
    items: [{ to: '/finance', label: 'Finance' }],
  },
];

const personIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="8" r="4" /><path d="M4 21v-1a8 8 0 0116 0v1" /></svg>
);
const pinIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 22s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12z" /><circle cx="12" cy="10" r="2.5" /></svg>
);
const gridIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></svg>
);

const icons: Record<string, ReactNode> = {
  '/hr': personIcon,
  '/branches': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="9" y="3" width="6" height="5" rx="1" /><rect x="3" y="16" width="6" height="5" rx="1" /><rect x="15" y="16" width="6" height="5" rx="1" /><path d="M12 8v4M6 16v-4h12v4" /></svg>
  ),
  '/settings/ai': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 3l1.9 4.6L18.5 9l-4.6 1.4L12 15l-1.9-4.6L5.5 9l4.6-1.4L12 3z" /></svg>
  ),
  '/quality': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 2l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17l-5.9 3 1.2-6.5L2.5 8.9 9.1 8z" /></svg>
  ),
  '/documents': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h6" /></svg>
  ),
  '/approvals': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" /></svg>
  ),
  '/assistant': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v4M8 22h8" /></svg>
  ),
  '/field': pinIcon,
  '/dashboard/ceo': gridIcon,
  '/dashboard/project-manager': gridIcon,
  '/dashboard/site-engineer': gridIcon,
  '/': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></svg>
  ),
  '/executive': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 20V10M18 20V4M6 20v-4" /></svg>
  ),
  '/leads': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="8" r="4" /><path d="M4 21v-1a8 8 0 0116 0v1" /></svg>
  ),
  '/clients': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" /></svg>
  ),
  '/boqs': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M9 11l3 3L22 4M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" /></svg>
  ),
  '/estimation/boq-item-masters': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 6h16M4 12h10M4 18h7" /><circle cx="19" cy="18" r="2.5" /></svg>
  ),
  '/inventory/material-categories': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M20.59 13.41L13.41 20.6a2 2 0 01-2.83 0L2.41 12.4A2 2 0 012 11V4a2 2 0 012-2h7c.53 0 1.04.21 1.41.59l8.18 8.18a2 2 0 010 2.83z" /><circle cx="7.5" cy="7.5" r="1.5" /></svg>
  ),
  '/inventory/materials': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" /><path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12" /></svg>
  ),
  '/labour/skill-categories': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 15a6 6 0 100-12 6 6 0 000 12z" /><path d="M8.5 13.5L6 22l6-3 6 3-2.5-8.5" /></svg>
  ),
  '/labour/labourers': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8z" /></svg>
  ),
  '/labour/labour-types': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="4" width="18" height="4" rx="1" /><rect x="3" y="10" width="18" height="4" rx="1" /><rect x="3" y="16" width="18" height="4" rx="1" /></svg>
  ),
  '/labour/labour-rates': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" /></svg>
  ),
  '/projects': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6" /></svg>
  ),
  '/contractors': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8z" /></svg>
  ),
  '/equipment/operations': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" /></svg>
  ),
  '/warehouses': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 21V9l9-5 9 5v12" /><path d="M7 21v-8h10v8M7 17h10" /></svg>
  ),
  '/safety': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3z" /><path d="M9 12l2 2 4-4" /></svg>
  ),
  '/equipment/equipment': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06A1.65 1.65 0 004.6 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06A1.65 1.65 0 009 4.6a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" /></svg>
  ),
  '/equipment/equipment-rates': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" /></svg>
  ),
  '/vendors/vendor-categories': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M20.59 13.41L13.41 20.6a2 2 0 01-2.83 0L2.41 12.4A2 2 0 012 11V4a2 2 0 012-2h7c.53 0 1.04.21 1.41.59l8.18 8.18a2 2 0 010 2.83z" /><circle cx="7.5" cy="7.5" r="1.5" /></svg>
  ),
  '/vendors/vendors': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" /><path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12" /></svg>
  ),
  '/procurement': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" /><path d="M3 6h18M16 10a4 4 0 01-8 0" /></svg>
  ),
  '/finance': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" /></svg>
  ),
};

/** True at/above Tailwind's `md` breakpoint (768px) — tablet and desktop both
 *  use the docked icon-rail layout; only phone-width screens fall back to the
 *  off-canvas drawer. Kept in sync via matchMedia. */
function useRailLayout() {
  const [isRailLayout, setIsRailLayout] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const handler = (e: MediaQueryListEvent) => setIsRailLayout(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return isRailLayout;
}

function SidebarNav({
  onNavigate,
  showLabels,
}: {
  onNavigate: () => void;
  showLabels: boolean;
}) {
  let userRoles: string[] = [];
  try { userRoles = JSON.parse(localStorage.getItem('auth_user') ?? '{}')?.roles ?? []; } catch { userRoles = []; }
  const isSuper = userRoles.includes('Super Admin');
  const { view } = useRoleView();
  // The Dashboard entry points at the active view's home; other entries are filtered to that view's pages.
  const inView = (i: NavItem) => (i.to === '/' ? true : navVisible(view, i.to));
  return (
    <nav>
      {NAV.map((section) => ({
        ...section,
        items: section.items
          .filter((i) => !i.roles || isSuper || i.roles.some((r) => userRoles.includes(r)))
          .filter(inView)
          .map((i) => (i.to === '/' ? { ...i, to: view.home } : i))
          .filter((i, idx, arr) => arr.findIndex((x) => x.to === i.to) === idx),
      })).filter((section) => section.items.length > 0).map((section) => (
        <div key={section.label}>
          {showLabels ? (
            <div className="font-mono text-[10px] tracking-[1.4px] uppercase text-white/40 px-[22px] pt-[18px] pb-2 relative z-10 whitespace-nowrap">
              {section.label}
            </div>
          ) : (
            <div className="h-px mx-3 mt-[18px] mb-2 bg-white/[0.08]" />
          )}
          {section.items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={onNavigate}
              title={showLabels ? undefined : item.label}
              className={({ isActive }) =>
                `flex items-center gap-3 py-2.5 text-[13.5px] font-medium border-l-[3px] relative z-10 transition-colors ${
                  showLabels ? 'px-[22px]' : 'px-0 justify-center'
                } ${
                  isActive
                    ? 'bg-[--amber]/10 border-l-[--amber] text-white'
                    : 'border-l-transparent text-[#c7d2dd] hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <span className="w-[17px] h-[17px] flex-shrink-0 opacity-90">{icons[item.to]}</span>
              <span
                className={`whitespace-nowrap overflow-hidden transition-[opacity,max-width] duration-150 ${
                  showLabels ? 'opacity-100 max-w-[160px]' : 'opacity-0 max-w-0'
                }`}
              >
                {item.label}
              </span>
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const isRailLayout = useRailLayout();

  const [sidebarOpen, setSidebarOpen] = useState(false); // mobile/tablet off-canvas drawer
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('sidebar_collapsed') === '1';
  }); // desktop icon-only rail, toggled by the menu button
  const [hovering, setHovering] = useState(false); // desktop hover-to-expand over the rail

  useEffect(() => startLabelLinking(), []);

  useEffect(() => {
    localStorage.setItem('sidebar_collapsed', collapsed ? '1' : '0');
  }, [collapsed]);

  // Single handler for the header menu button.
  // - Below `lg`, only sidebarOpen has any visual effect (opens the drawer).
  // - At/above `lg`, only collapsed has any visual effect (toggles the rail).
  function handleMenuToggle() {
    setSidebarOpen(true);
    setCollapsed((c) => !c);
  }

  function handleLogout() {
    localStorage.removeItem('auth_token');
    clearActiveView();
    navigate('/login');
  }

  const storedUser = localStorage.getItem('auth_user');
  const userName = (() => {
    if (!storedUser) return 'Signed in';

    try {
      const parsedUser = JSON.parse(storedUser);
      return parsedUser?.name || parsedUser?.email || parsedUser?.full_name || 'Signed in';
    } catch {
      return storedUser || 'Signed in';
    }
  })();

  // Gmail-style behavior: collapsed rail on tablet & desktop, but hovering it
  // flies it out over the content at full width instead of pushing the layout.
  const flyout = isRailLayout && collapsed && hovering;
  const showLabels = !isRailLayout || !collapsed || hovering;
  const railGridCols = collapsed ? '76px 1fr' : '260px 1fr';

  // NOTE: never combine this with a bare `relative` class on the aside itself —
  // Tailwind emits position utilities in the fixed order static/fixed/absolute/
  // relative/sticky, so an unscoped `relative` would always beat `fixed` in the
  // cascade and silently collapse the drawer to its content height. `relative`
  // is used here (not `static`) purely so the docked rail still anchors the
  // absolutely-positioned background pattern inside it.
  const asidePositionClass = flyout
    ? 'md:fixed md:inset-y-0 md:left-0 md:w-[260px] md:shadow-[4px_0_24px_rgba(10,20,35,0.35)] md:z-40'
    : collapsed
      ? 'md:relative md:col-start-1 md:w-[76px] md:shadow-none md:z-auto'
      : 'md:relative md:col-start-1 md:w-[260px] md:shadow-none md:z-auto';

  return (
    <div
      className="min-h-screen grid grid-rows-[60px_1fr_auto] md:grid-rows-[68px_1fr_44px] relative transition-[grid-template-columns] duration-200 ease-out"
      style={isRailLayout ? { gridTemplateColumns: railGridCols } : undefined}
    >
      {/* Phone-only backdrop, shown only while the drawer is open */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 md:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar — off-canvas drawer on mobile/tablet; collapsible icon rail
          with a hover flyout on desktop */}
      <aside
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        className={`fixed inset-y-0 left-0 z-40 w-[260px] md:row-span-3 text-[#dce4ec] flex flex-col overflow-hidden transition-[width,transform,box-shadow] duration-200 ease-out md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } ${asidePositionClass}`}
        style={{ background: 'linear-gradient(180deg, var(--navy) 0%, var(--navy-deep) 100%)' }}
      >
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(255,255,255,0.035) 0px, rgba(255,255,255,0.035) 1px, transparent 1px, transparent 32px), repeating-linear-gradient(90deg, rgba(255,255,255,0.035) 0px, rgba(255,255,255,0.035) 1px, transparent 1px, transparent 32px)',
          }}
        />
        <div
          className={`flex items-center gap-2.5 py-5 border-b border-white/[0.09] relative z-10 ${
            showLabels ? 'px-[22px]' : 'px-0 justify-center'
          }`}
        >
          <div className="w-[34px] h-[34px] flex-shrink-0 border-[1.5px] border-[--amber] rounded-md flex items-center justify-center font-display font-bold text-sm text-[--amber] relative">
            C3
            <span className="absolute -top-1 -right-1 w-1.5 h-1.5 rounded-full bg-[--green]" style={{ boxShadow: '0 0 0 2px var(--navy)' }} />
          </div>
          <div
            className={`flex-1 min-w-0 overflow-hidden transition-[opacity,max-width] duration-150 ${
              showLabels ? 'opacity-100 max-w-[180px]' : 'opacity-0 max-w-0'
            }`}
          >
            <div className="font-display font-semibold text-[16.5px] text-white leading-tight whitespace-nowrap">Constro360</div>
            <div className="font-mono text-[10px] text-[--steel-light] tracking-wide mt-0.5 whitespace-nowrap">SITE OPS PLATFORM</div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="md:hidden w-8 h-8 flex-shrink-0 rounded-md flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10"
            aria-label="Close menu"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><path d="M18 6L6 18M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overflow-x-hidden pb-2">
          <SidebarNav onNavigate={() => setSidebarOpen(false)} showLabels={showLabels} />
        </div>

        <div
          className={`mt-auto py-4 border-t border-white/[0.09] flex items-center gap-2.5 relative z-10 ${
            showLabels ? 'px-[22px]' : 'px-0 justify-center'
          }`}
        >
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center font-display font-bold text-xs text-white flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, var(--amber), var(--rust))' }}
          >
            {(localStorage.getItem('auth_user_initials') || 'U').slice(0, 2).toUpperCase()}
          </div>
          <div
            className={`leading-tight flex-1 min-w-0 overflow-hidden transition-[opacity,max-width] duration-150 ${
              showLabels ? 'opacity-100 max-w-[160px]' : 'opacity-0 max-w-0'
            }`}
          >
            <div className="text-[12.5px] font-semibold text-white truncate whitespace-nowrap">{userName}</div>
            <button onClick={handleLogout} className="font-mono text-[10px] text-[--steel-light] hover:text-[--amber] transition-colors whitespace-nowrap">
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* Header */}
      <header className="bg-white border-b border-[--line] flex items-center px-3 sm:px-4 lg:px-6 gap-2 sm:gap-3 lg:gap-5 min-w-0 md:col-start-2">
        <button
          onClick={handleMenuToggle}
          className="w-9 h-9 flex-shrink-0 rounded-lg border border-[--line] flex items-center justify-center text-[--ink] hover:bg-[--paper] transition-colors"
          aria-label="Toggle menu"
          aria-expanded={isRailLayout ? !collapsed : sidebarOpen}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-[18px] h-[18px]"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>

        <div className="mr-auto flex items-center gap-2.5 min-w-0">
          <div className="hidden sm:flex w-8 h-8 rounded-lg items-center justify-center bg-[--paper] border border-[--line] flex-shrink-0">
            <svg viewBox="0 0 24 24" fill="none" stroke="var(--navy)" strokeWidth="1.8" className="w-4 h-4"><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></svg>
          </div>
          <span className="font-mono text-[11px] text-[--steel] tracking-wide truncate">
            Constro360 <span className="opacity-40 hidden sm:inline">/</span> <b className="text-[--ink] font-semibold hidden sm:inline">Company Panel</b>
          </span>
        </div>

        <RoleSwitcher />

        <button className="w-9 h-9 flex-shrink-0 rounded-lg border border-[--line] flex items-center justify-center text-[--ink] relative hover:bg-[--paper] transition-colors">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="w-[17px] h-[17px]"><path d="M18 8a6 6 0 00-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 01-3.46 0" /></svg>
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[--rust] border-[1.5px] border-white" />
        </button>
      </header>

      {/* Main */}
      <main className="bg-grid overflow-y-auto min-w-0 md:col-start-2"><ErrorBoundary key={location.pathname}>{children}</ErrorBoundary></main>
      <AssistantWidget />

      {/* Footer — title-block style */}
      <footer className="bg-white border-t border-[--line] flex items-center px-3 sm:px-4 lg:px-6 py-2 lg:py-0 gap-3 lg:gap-5 font-mono text-[10px] lg:text-[10.5px] text-[--steel] overflow-x-auto whitespace-nowrap md:col-start-2">
        <span><b className="text-[--ink]">CONSTRO360</b></span>
        <span className="text-[--line] hidden sm:inline">|</span>
        <span className="hidden sm:inline">REV 03</span>
        <span className="text-[--line] hidden lg:inline">|</span>
        <span className="flex items-center gap-1.5 text-[--green]">
          <span className="w-1.5 h-1.5 rounded-full bg-[--green] flex-shrink-0" />
          <span>All systems synced</span>
        </span>
        <div className="ml-auto flex items-center gap-3 lg:gap-4">
          <span className="hidden md:inline">© 2026 Constro360</span>
          <span>v2.4.1</span>
        </div>
      </footer>
    </div>
  );
}