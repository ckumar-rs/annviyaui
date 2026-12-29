export type DashboardTab = 'metrics' | 'orders' | 'products' | 'revenue';

const VALID_TABS: DashboardTab[] = ['metrics', 'orders', 'products', 'revenue'];
const ADMIN_RETURN_TAB_KEY = 'admin:returnTab';

export const DASHBOARD_TAB_LABELS: Record<DashboardTab, string> = {
  metrics: 'Key Metrics',
  orders: 'Orders by Status',
  products: 'Top Selling Products',
  revenue: 'Revenue by Day',
};

export function parseDashboardTab(value: string | undefined): DashboardTab {
  // Legacy hash from removed Quick Actions tab
  if (value === 'actions') return 'metrics';
  if (value && VALID_TABS.includes(value as DashboardTab)) {
    return value as DashboardTab;
  }
  return 'metrics';
}

export function parseDashboardTabFromHash(hash: string): DashboardTab {
  return parseDashboardTab(hash.replace(/^#/, '') || undefined);
}

/** Dashboard URL — overview, dedicated Orders dashboard, or legacy hash anchors. */
export function adminDashboardHref(tab: DashboardTab = 'metrics'): string {
  if (tab === 'orders') return '/admin/orders-dashboard';
  return tab === 'metrics' ? '/admin' : `/admin#${tab}`;
}

/** Remember which dashboard tab to restore when leaving admin sub-pages. */
export function setAdminReturnTab(tab: DashboardTab): void {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(ADMIN_RETURN_TAB_KEY, tab);
}

export function getAdminReturnTab(fallback: DashboardTab = 'metrics'): DashboardTab {
  if (typeof window === 'undefined') return fallback;
  const stored = sessionStorage.getItem(ADMIN_RETURN_TAB_KEY);
  return stored ? parseDashboardTab(stored) : fallback;
}

export function getAdminBackLabel(tab: DashboardTab): string {
  if (tab === 'metrics') {
    return 'Back to Dashboard';
  }
  if (tab === 'orders') {
    return 'Back to Orders dashboard';
  }
  return `Back to ${DASHBOARD_TAB_LABELS[tab]}`;
}

/** Call before navigating from the dashboard to an admin sub-page. */
export function rememberAdminReturnTab(tab: DashboardTab): void {
  setAdminReturnTab(tab);
}
