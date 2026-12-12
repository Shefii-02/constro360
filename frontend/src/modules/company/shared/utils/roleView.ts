import { useCallback, useSyncExternalStore } from 'react';

/**
 * "View as" — which role's workspace is on screen. It decides the sidebar pages and the
 * Dashboard link. It does not grant access: permissions still come from the user's real
 * role and the module feature flags. A Super Admin can open any view; other users get
 * only the views for the roles they actually hold.
 */
export interface RoleView {
  key: string;
  label: string;
  /** Role names that unlock this view (Super Admin can open all); null for the all-access admin view. */
  roles: string[] | null;
  /** Where "Dashboard" and the switcher take you. */
  home: string;
  hint: string;
  dot: string;
  /** Sidebar pages for this view. '*' = everything. */
  nav: string[] | '*';
}

export const ROLE_VIEWS: RoleView[] = [
  { key: 'admin', label: 'Admin', roles: null, home: '/', hint: 'Everything, company-wide', dot: '#8a94a3', nav: '*' },
  {
    key: 'ceo', label: 'CEO', roles: ['CEO'], home: '/dashboard/ceo', hint: 'Company performance and approvals', dot: '#c9852b',
    nav: ['/dashboard/ceo', '/approvals', '/projects', '/finance', '/leads', '/clients', '/quality', '/safety', '/hr', '/branches', '/documents', '/assistant', '/settings/ai'],
  },
  {
    key: 'executive', label: 'Executive BI', roles: ['CEO', 'Finance Manager'], home: '/executive', hint: 'Company-wide KPIs, finance, operations and risk', dot: '#1f3a5f',
    nav: ['/executive', '/approvals', '/finance', '/projects', '/leads', '/clients', '/procurement', '/documents', '/assistant'],
  },
  {
    key: 'project-manager', label: 'Project Manager', roles: ['Project Manager'], home: '/dashboard/project-manager', hint: 'Projects, crews, quality and safety', dot: '#2c5f8a',
    nav: ['/dashboard/project-manager', '/projects', '/contractors', '/quality', '/safety', '/labour/labourers', '/equipment/operations', '/inventory/materials', '/warehouses', '/documents', '/approvals', '/assistant'],
  },
  {
    key: 'site-engineer', label: 'Site Engineer', roles: ['Site Engineer'], home: '/dashboard/site-engineer', hint: 'Today on site', dot: '#2f7d5b',
    nav: ['/dashboard/site-engineer', '/projects', '/field', '/labour/labourers', '/inventory/materials', '/quality', '/safety', '/documents', '/assistant'],
  },
  {
    key: 'finance', label: 'Finance', roles: ['Finance Manager'], home: '/finance', hint: 'Invoices, payments and budgets', dot: '#6b4fa0',
    nav: ['/finance', '/approvals', '/clients', '/procurement', '/vendors/vendors', '/projects', '/assistant'],
  },
  {
    key: 'hr', label: 'HR', roles: ['HR Manager'], home: '/hr', hint: 'People, attendance and payroll', dot: '#b3475a',
    nav: ['/hr', '/branches', '/field', '/labour/labourers', '/labour/skill-categories', '/approvals', '/settings/ai'],
  },
  {
    key: 'procurement', label: 'Procurement', roles: ['Procurement Manager'], home: '/procurement', hint: 'Purchases and vendors', dot: '#3f8f9b',
    nav: ['/procurement', '/vendors/vendors', '/inventory/materials', '/inventory/material-categories', '/warehouses', '/approvals', '/assistant'],
  },
  {
    key: 'warehouse', label: 'Warehouse', roles: ['Warehouse Manager'], home: '/warehouses', hint: 'Stock, transfers and receiving', dot: '#8a6d3b',
    nav: ['/warehouses', '/inventory/materials', '/inventory/material-categories', '/procurement', '/approvals'],
  },
  {
    key: 'department-head', label: 'Department Head', roles: ['Department Head'], home: '/projects', hint: 'Team, projects and approvals', dot: '#5b6c8f',
    nav: ['/projects', '/approvals', '/hr', '/documents', '/assistant'],
  },
  { key: 'field', label: 'Field Staff', roles: ['Field Staff'], home: '/field', hint: 'GPS check-in and daily work', dot: '#4d8a3a', nav: ['/field'] },
];

const KEY = 'active_view';
const listeners = new Set<() => void>();

export function getUserRoles(): string[] {
  try {
    return JSON.parse(localStorage.getItem('auth_user') ?? '{}')?.roles ?? [];
  } catch {
    return [];
  }
}

/** Views this user may open. Super Admin: all. Others: one per role they hold. */
export function availableViews(roles: string[] = getUserRoles()): RoleView[] {
  if (roles.includes('Super Admin')) return ROLE_VIEWS;
  const own = ROLE_VIEWS.filter((v) => v.roles?.some((r) => roles.includes(r)));
  return own.length ? own : ROLE_VIEWS.filter((v) => v.key === 'admin');
}

export function currentView(): RoleView {
  const avail = availableViews();
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(KEY);
  } catch {
    stored = null;
  }
  return avail.find((v) => v.key === stored) ?? avail[0];
}

export function setActiveView(key: string) {
  if (!availableViews().some((v) => v.key === key)) return;
  try {
    localStorage.setItem(KEY, key);
  } catch {
    /* storage unavailable: the view just won't persist */
  }
  listeners.forEach((l) => l());
}

export function clearActiveView() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener('storage', cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', cb);
  };
}

export function useRoleView() {
  const key = useSyncExternalStore(subscribe, () => currentView().key, () => 'admin');
  const views = availableViews();
  const view = views.find((v) => v.key === key) ?? views[0];
  const select = useCallback((k: string) => setActiveView(k), []);
  return { view, views, select, canSwitch: views.length > 1 };
}

export function navVisible(view: RoleView, to: string): boolean {
  return view.nav === '*' || view.nav.includes(to);
}
