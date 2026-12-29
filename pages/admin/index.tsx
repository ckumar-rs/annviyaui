import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  AdminLinkBtn,
  AdminPage,
  AdminPanel,
  AdminStat,
  SectionLabel,
} from '@/components/admin/ui';
import { useAuth } from '@/context/AuthContext';
import { canManageStore } from '@/lib/storeAccess';
import { SEO } from '@/components/SEO';
import { EmptyState } from '@/components/EmptyState';
import {
  analyticsService,
  DashboardStats,
  OrdersSummary,
  RevenueStats,
  TopProduct,
  TimeSeriesData,
} from '@/services/analyticsService';
import { notificationService } from '@/services/notificationService';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { AdminDashboardSkeleton } from '@/components/skeletons/AppSkeletons';
import { ChartCard } from '@/components/ChartCard';
import { ORDER_STATUS_DISPLAY_ORDER } from '@/utils/colorUtils';
import { parseDashboardTabFromHash, rememberAdminReturnTab } from '@/lib/adminDashboard';
import { GoLiveChecklist } from '@/components/admin/GoLiveChecklist';
import { useCurrency } from '@/context/CurrencyContext';
import {
  CheckCircle2,
  Package,
  ShoppingBag,
  TrendingUp,
  Users,
  X,
} from '@/components/platform/icons';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';

type ChartSeries = {
  title: string;
  dataKey: string;
  color: string;
  accentGradient: string;
  type: 'line' | 'bar';
  formatValue?: (value: number) => string;
};

const REVENUE_SERIES: ChartSeries = {
  title: 'Revenue',
  dataKey: 'totalRevenue',
  color: '#1a4334',
  accentGradient: 'from-teal-400 via-teal-500 to-teal-600',
  type: 'line',
};

const METRIC_SERIES: Record<string, ChartSeries> = {
  revenue: REVENUE_SERIES,
  orders: {
    title: 'Orders',
    dataKey: 'totalOrders',
    color: '#2563eb',
    accentGradient: 'from-blue-400 via-blue-500 to-blue-600',
    type: 'line',
  },
  aov: {
    title: 'Average order value',
    dataKey: 'averageOrderValue',
    color: '#059669',
    accentGradient: 'from-emerald-400 via-emerald-500 to-emerald-600',
    type: 'line',
  },
  completed: {
    title: 'Completed orders',
    dataKey: 'completedOrders',
    color: '#16a34a',
    accentGradient: 'from-green-400 via-green-500 to-green-600',
    type: 'line',
  },
  customers: {
    title: 'Customers',
    dataKey: 'totalCustomers',
    color: '#4f46e5',
    accentGradient: 'from-indigo-400 via-indigo-500 to-indigo-600',
    type: 'bar',
  },
};

const EMPTY_STATS: DashboardStats = {
  totalOrders: 0,
  completedOrders: 0,
  pendingOrders: 0,
  totalRevenue: 0,
  averageOrderValue: 0,
  totalCustomers: 0,
  period: { startDate: '', endDate: '' },
};

const EMPTY_ORDERS_SUMMARY: OrdersSummary = {
  byStatus: [],
  period: { startDate: '', endDate: '' },
};

type GroupBy = 'day' | 'month' | 'year';
type DatePreset = 'today' | 'last7' | 'last30' | 'last90' | 'custom';

interface DateFilters {
  startDate: string;
  endDate: string;
  groupBy: GroupBy;
}

function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function defaultDateFilters(): DateFilters {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 30);
  return {
    startDate: formatLocalDate(start),
    endDate: formatLocalDate(end),
    groupBy: 'day',
  };
}

export default function AdminDashboard() {
  const { format } = useCurrency();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats>(EMPTY_STATS);
  const [ordersSummary, setOrdersSummary] = useState<OrdersSummary>(EMPTY_ORDERS_SUMMARY);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [timeSeriesData, setTimeSeriesData] = useState<TimeSeriesData[]>([]);
  const [revenueStats, setRevenueStats] = useState<RevenueStats | null>(null);
  const [appliedFilters, setAppliedFilters] = useState<DateFilters>(defaultDateFilters);
  const [draftFilters, setDraftFilters] = useState<DateFilters>(defaultDateFilters);
  const [showDateFilters, setShowDateFilters] = useState(false);
  const [activePreset, setActivePreset] = useState<DatePreset>('last30');
  const [activeSeriesKey, setActiveSeriesKey] = useState<keyof typeof METRIC_SERIES>('revenue');

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncFromHash = () => {
      const tab = parseDashboardTabFromHash(window.location.hash);
      const el = document.getElementById(`dash-${tab}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };

    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  const applyPreset = (preset: DatePreset) => {
    if (preset === 'custom') {
      setDraftFilters(appliedFilters);
      setShowDateFilters(true);
      setActivePreset('custom');
      return;
    }

    const today = new Date();
    const start = new Date();

    switch (preset) {
      case 'today':
        start.setHours(0, 0, 0, 0);
        break;
      case 'last7':
        start.setDate(today.getDate() - 7);
        break;
      case 'last30':
        start.setDate(today.getDate() - 30);
        break;
      case 'last90':
        start.setDate(today.getDate() - 90);
        break;
      default:
        return;
    }

    const next: DateFilters = {
      startDate: formatLocalDate(start),
      endDate: formatLocalDate(today),
      groupBy: appliedFilters.groupBy,
    };
    setActivePreset(preset);
    setDraftFilters(next);
    setAppliedFilters(next);
    setShowDateFilters(false);
  };

  const applyCustomFilters = () => {
    if (!draftFilters.startDate || !draftFilters.endDate) {
      notificationService.error('Please select both start and end dates.');
      return;
    }
    if (draftFilters.startDate > draftFilters.endDate) {
      notificationService.error('Start date must be before end date.');
      return;
    }
    setActivePreset('custom');
    setAppliedFilters({ ...draftFilters });
    setShowDateFilters(false);
  };

  const fetchDashboardData = useCallback(async () => {
    setRefreshing(true);
    setLoadError(null);

    try {
      const { startDate, endDate, groupBy } = appliedFilters;
      const results = await Promise.allSettled([
        analyticsService.getDashboardStats(startDate, endDate),
        analyticsService.getOrdersSummary(startDate, endDate),
        analyticsService.getTopProducts(100, startDate, endDate),
        analyticsService.getTimeSeriesData(startDate, endDate, groupBy),
        analyticsService.getRevenue(startDate, endDate),
      ]);

      const [statsResult, summaryResult, productsResult, timeSeriesResult, revenueResult] = results;
      const errors: string[] = [];

      if (statsResult.status === 'fulfilled') {
        setDashboardStats(statsResult.value);
      } else {
        errors.push('summary metrics');
        setDashboardStats({
          ...EMPTY_STATS,
          period: { startDate, endDate },
        });
      }

      if (summaryResult.status === 'fulfilled') {
        setOrdersSummary(summaryResult.value);
      } else {
        errors.push('orders by status');
        setOrdersSummary({
          ...EMPTY_ORDERS_SUMMARY,
          period: { startDate, endDate },
        });
      }

      if (productsResult.status === 'fulfilled') {
        setTopProducts(productsResult.value);
      } else {
        errors.push('top products');
        setTopProducts([]);
      }

      if (timeSeriesResult.status === 'fulfilled') {
        setTimeSeriesData(timeSeriesResult.value);
      } else {
        errors.push('time-series charts');
        setTimeSeriesData([]);
      }

      if (revenueResult.status === 'fulfilled') {
        setRevenueStats(revenueResult.value);
      } else {
        errors.push('revenue breakdown');
        setRevenueStats(null);
      }

      if (errors.length > 0) {
        const message = `Could not load: ${errors.join(', ')}. Check that the API is running and you are logged in as admin.`;
        setLoadError(message);
        notificationService.error(message);
      }
    } finally {
      setRefreshing(false);
      setInitialLoading(false);
    }
  }, [appliedFilters]);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      router.push('/login?redirect=' + encodeURIComponent('/admin'));
      return;
    }
    if (!canManageStore(user)) {
      router.replace('/');
      return;
    }
    fetchDashboardData();
  }, [authLoading, isAuthenticated, user?.id, user?.role, fetchDashboardData, router]);

  const revenueRows = useMemo(
    () => [...(revenueStats?.dailyRevenue ?? [])].sort((a, b) => a.date.localeCompare(b.date)),
    [revenueStats]
  );
  const recentRevenue = useMemo(() => [...revenueRows].slice(-7).reverse(), [revenueRows]);
  const statusTiles = useMemo(() => {
    const byStatusMap = new Map(ordersSummary.byStatus.map((item) => [item.status, item]));
    const known = ORDER_STATUS_DISPLAY_ORDER.map((status) => ({
      status,
      count: byStatusMap.get(status)?.count ?? 0,
      totalAmount: byStatusMap.get(status)?.totalAmount ?? 0,
    }));
    const extras = ordersSummary.byStatus
      .filter((item) => !ORDER_STATUS_DISPLAY_ORDER.includes(item.status as (typeof ORDER_STATUS_DISPLAY_ORDER)[number]))
      .map((item) => ({
        status: item.status,
        count: item.count,
        totalAmount: item.totalAmount,
      }));
    return [...known, ...extras].filter((s) => s.count > 0 || ORDER_STATUS_DISPLAY_ORDER.slice(0, 4).includes(s.status as (typeof ORDER_STATUS_DISPLAY_ORDER)[number]));
  }, [ordersSummary.byStatus]);
  const topProductRows = useMemo(() => topProducts.slice(0, 5), [topProducts]);
  const activeSeries = {
    ...(METRIC_SERIES[activeSeriesKey] || REVENUE_SERIES),
    formatValue:
      activeSeriesKey === 'revenue' || activeSeriesKey === 'aov'
        ? (v: number) => format(v)
        : (METRIC_SERIES[activeSeriesKey] || REVENUE_SERIES).formatValue,
  };
  const chartData = useMemo(() => {
    const normalizePoint = (item: TimeSeriesData | Record<string, unknown>) => ({
      date: String((item as TimeSeriesData).date ?? (item as Record<string, unknown>).Date ?? ''),
      totalOrders: Number((item as TimeSeriesData).totalOrders ?? (item as Record<string, unknown>).TotalOrders ?? 0),
      completedOrders: Number(
        (item as TimeSeriesData).completedOrders ?? (item as Record<string, unknown>).CompletedOrders ?? 0
      ),
      totalRevenue: Number((item as TimeSeriesData).totalRevenue ?? (item as Record<string, unknown>).TotalRevenue ?? 0),
      averageOrderValue: Number(
        (item as TimeSeriesData).averageOrderValue ?? (item as Record<string, unknown>).AverageOrderValue ?? 0
      ),
      totalCustomers: Number(
        (item as TimeSeriesData).totalCustomers ?? (item as Record<string, unknown>).TotalCustomers ?? 0
      ),
    });

    if (timeSeriesData.length > 0) {
      return timeSeriesData.map(normalizePoint);
    }

    if (dashboardStats.totalOrders > 0 || dashboardStats.totalRevenue > 0) {
      return [
        normalizePoint({
          date: appliedFilters.endDate,
          totalOrders: dashboardStats.totalOrders,
          completedOrders: dashboardStats.completedOrders,
          totalRevenue: dashboardStats.totalRevenue,
          averageOrderValue: dashboardStats.averageOrderValue,
          totalCustomers: dashboardStats.totalCustomers,
        }),
      ];
    }

    return [];
  }, [timeSeriesData, dashboardStats, appliedFilters.endDate]);

  if (authLoading) {
    return (
      <AdminShell>
        <AdminDashboardSkeleton />
      </AdminShell>
    );
  }

  if (!isAuthenticated || !canManageStore(user)) {
    return null;
  }

  const presetBtn = (key: DatePreset, label: string) => (
    <button
      key={key}
      type="button"
      onClick={() => applyPreset(key)}
      className={`touch-manipulation rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
        activePreset === key
          ? 'bg-button text-button-text'
          : 'text-foreground/60 hover:bg-foreground/5 hover:text-foreground'
      }`}
    >
      {label}
    </button>
  );

  const metricActive = (key: keyof typeof METRIC_SERIES) =>
    activeSeriesKey === key
      ? 'ring-2 ring-button/40 border-button/30'
      : 'hover:border-foreground/25';

  return (
    <>
      <SEO
        title="Admin Dashboard - Tillwise"
        description="Admin dashboard for managing Tillwise e-commerce platform"
        keywords="admin, dashboard, management, Tillwise"
      />
      <AdminShell>
        <AdminPage wide>
          <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <VStack gap={1} className="min-w-0">
              <Heading level={1}>Dashboard</Heading>
              <Text type="supporting" as="p" display="block">
                {`Welcome back${user?.name ? `, ${user.name}` : ''}. Sales, fulfillment, and catalog at a glance.`}
              </Text>
            </VStack>
            <HStack gap={2} wrap="wrap" className="shrink-0">
              <AdminLinkBtn href="/admin/products/new" variant="primary">
                <Package className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
                Add product
              </AdminLinkBtn>
              <AdminLinkBtn href="/admin/orders-dashboard">
                <ShoppingBag className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
                Orders dashboard
              </AdminLinkBtn>
            </HStack>
          </header>

          <GoLiveChecklist />

          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex flex-wrap items-center gap-0.5 rounded-lg border border-foreground/10 bg-contrast p-0.5">
              {presetBtn('today', 'Today')}
              {presetBtn('last7', '7d')}
              {presetBtn('last30', '30d')}
              {presetBtn('last90', '90d')}
              {presetBtn('custom', 'Custom')}
            </div>
            <div className="flex items-center gap-3 text-xs text-foreground/50">
              <span className="tabular-nums">
                {appliedFilters.startDate} → {appliedFilters.endDate}
              </span>
              {refreshing ? (
                <span className="inline-flex items-center gap-1 text-button">
                  <LoadingSpinner size="sm" />
                  Updating
                </span>
              ) : null}
              <select
                value={appliedFilters.groupBy}
                aria-label="Group chart by"
                onChange={(e) => {
                  const groupBy = e.target.value as GroupBy;
                  setAppliedFilters((prev) => ({ ...prev, groupBy }));
                  setDraftFilters((prev) => ({ ...prev, groupBy }));
                }}
                className="rounded-md border border-foreground/12 bg-contrast px-2 py-1.5 text-xs font-medium text-foreground"
              >
                <option value="day">By day</option>
                <option value="month">By month</option>
                <option value="year">By year</option>
              </select>
            </div>
          </div>

          {showDateFilters ? (
            <AdminPanel className="mb-5">
              <div className="flex items-start justify-between gap-2 mb-3">
                <p className="text-sm font-semibold text-foreground">Custom range</p>
                <button
                  type="button"
                  onClick={() => setShowDateFilters(false)}
                  className="touch-manipulation rounded-md p-1 text-foreground/45 hover:bg-foreground/5"
                  aria-label="Close custom range"
                >
                  <X className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
                <label className="flex-1 text-xs font-medium text-foreground/55">
                  Start
                  <input
                    type="date"
                    value={draftFilters.startDate}
                    onChange={(e) => setDraftFilters((prev) => ({ ...prev, startDate: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-foreground/12 bg-primary/30 px-3 py-2 text-sm text-foreground"
                  />
                </label>
                <label className="flex-1 text-xs font-medium text-foreground/55">
                  End
                  <input
                    type="date"
                    value={draftFilters.endDate}
                    max={formatLocalDate(new Date())}
                    onChange={(e) => setDraftFilters((prev) => ({ ...prev, endDate: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-foreground/12 bg-primary/30 px-3 py-2 text-sm text-foreground"
                  />
                </label>
                <button
                  type="button"
                  onClick={applyCustomFilters}
                  className="touch-manipulation rounded-md bg-button text-button-text px-4 py-2 text-sm font-semibold"
                >
                  Apply
                </button>
              </div>
            </AdminPanel>
          ) : null}

          {loadError ? (
            <div className="mb-5 rounded-lg border border-red-400/35 bg-red-500/10 px-4 py-3 text-sm text-red-800">
              {loadError}
            </div>
          ) : null}

          {initialLoading ? (
            <AdminDashboardSkeleton />
          ) : (
            <div className={`space-y-6 ${refreshing ? 'opacity-60 pointer-events-none' : ''}`}>
              <section id="dash-metrics">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 min-w-0">
                  <button
                    type="button"
                    className={`text-left touch-manipulation w-full bg-transparent border-0 p-0 rounded-lg ${metricActive('revenue')}`}
                    onClick={() => setActiveSeriesKey('revenue')}
                  >
                    <Card padding={0} elevation="none" className="w-full overflow-hidden">
                      <AdminStat
                        label="Revenue"
                        value={format(dashboardStats.totalRevenue)}
                        icon={TrendingUp}
                        tone="ok"
                      />
                    </Card>
                  </button>
                  <button
                    type="button"
                    className={`text-left touch-manipulation w-full bg-transparent border-0 p-0 rounded-lg ${metricActive('orders')}`}
                    onClick={() => setActiveSeriesKey('orders')}
                  >
                    <Card padding={0} elevation="none" className="w-full overflow-hidden">
                      <AdminStat
                        label="Orders"
                        value={String(dashboardStats.totalOrders)}
                        icon={ShoppingBag}
                        hint={`${dashboardStats.pendingOrders} pending`}
                      />
                    </Card>
                  </button>
                  <button
                    type="button"
                    className={`text-left touch-manipulation w-full bg-transparent border-0 p-0 rounded-lg ${metricActive('aov')}`}
                    onClick={() => setActiveSeriesKey('aov')}
                  >
                    <Card padding={0} elevation="none" className="w-full overflow-hidden">
                      <AdminStat
                        label="AOV"
                        value={format(dashboardStats.averageOrderValue)}
                        icon={TrendingUp}
                      />
                    </Card>
                  </button>
                  <button
                    type="button"
                    className={`text-left touch-manipulation w-full bg-transparent border-0 p-0 rounded-lg ${metricActive('completed')}`}
                    onClick={() => setActiveSeriesKey('completed')}
                  >
                    <Card padding={0} elevation="none" className="w-full overflow-hidden">
                      <AdminStat
                        label="Completed"
                        value={String(dashboardStats.completedOrders)}
                        icon={CheckCircle2}
                        tone="ok"
                      />
                    </Card>
                  </button>
                  <button
                    type="button"
                    className={`text-left touch-manipulation w-full bg-transparent border-0 p-0 rounded-lg col-span-2 lg:col-span-1 ${metricActive('customers')}`}
                    onClick={() => setActiveSeriesKey('customers')}
                  >
                    <Card padding={0} elevation="none" className="w-full overflow-hidden">
                      <AdminStat
                        label="Customers"
                        value={String(dashboardStats.totalCustomers)}
                        icon={Users}
                      />
                    </Card>
                  </button>
                </div>
              </section>

              <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                <AdminPanel className="lg:col-span-3 min-w-0">
                  <div className="flex items-baseline justify-between gap-2 mb-1">
                    <SectionLabel>{activeSeries.title}</SectionLabel>
                    <p className="text-[11px] text-foreground/45">Tap a metric to switch</p>
                  </div>
                  {chartData.length === 0 ? (
                    <EmptyState
                      variant="orders"
                      title="No chart data yet"
                      description="Place a test order or widen the date range."
                      action={{ label: 'View storefront', href: '/products' }}
                    />
                  ) : (
                    <ChartCard
                      title={activeSeries.title}
                      data={chartData}
                      dataKey={activeSeries.dataKey}
                      color={activeSeries.color}
                      accentGradient={activeSeries.accentGradient}
                      type={activeSeries.type}
                      formatValue={activeSeries.formatValue}
                      showTitle={false}
                      compact
                    />
                  )}
                </AdminPanel>

                <section id="dash-orders" className="lg:col-span-2 min-w-0">
                  <div className="flex items-baseline justify-between gap-2 mb-3">
                    <SectionLabel>Orders by status</SectionLabel>
                    <AdminLinkBtn
                      href="/admin/orders-dashboard"
                      variant="ghost"
                      className="!py-1 !px-2 text-xs"
                    >
                      Full dashboard
                    </AdminLinkBtn>
                  </div>
                  <AdminPanel padded={false}>
                    <ul className="divide-y divide-foreground/8">
                      {statusTiles.slice(0, 4).map((statusItem) => (
                        <li key={statusItem.status}>
                          <button
                            type="button"
                            className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left touch-manipulation hover:bg-foreground/[0.03]"
                            onClick={() => {
                              rememberAdminReturnTab('orders');
                              router.push(`/admin/orders?status=${encodeURIComponent(statusItem.status)}`);
                            }}
                          >
                            <span className="text-sm font-medium text-foreground">{statusItem.status}</span>
                            <span className="flex items-baseline gap-2 shrink-0">
                              <span className="font-display text-base font-semibold tabular-nums text-foreground">
                                {statusItem.count}
                              </span>
                              <span className="text-[11px] tabular-nums text-foreground/45">
                                {format(statusItem.totalAmount)}
                              </span>
                            </span>
                          </button>
                        </li>
                      ))}
                      {statusTiles.length === 0 ? (
                        <li className="px-4 py-6 text-sm text-foreground/50 text-center">No orders in range</li>
                      ) : null}
                    </ul>
                  </AdminPanel>
                </section>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <section id="dash-products" className="min-w-0">
                  <div className="flex items-baseline justify-between gap-2 mb-3">
                    <SectionLabel>Top products</SectionLabel>
                    <AdminLinkBtn href="/admin/products" variant="ghost" className="!py-1 !px-2 text-xs">
                      Catalog
                    </AdminLinkBtn>
                  </div>
                  <AdminPanel padded={false}>
                    {topProductRows.length === 0 ? (
                      <p className="px-4 py-6 text-sm text-foreground/50 text-center">No product sales in this range.</p>
                    ) : (
                      <ul className="divide-y divide-foreground/8">
                        {topProductRows.map((product, index) => (
                          <li
                            key={product.productId}
                            className="flex items-start justify-between gap-3 px-4 py-2.5 min-w-0"
                          >
                            <div className="min-w-0 flex gap-2.5">
                              <span className="text-[11px] font-semibold tabular-nums text-foreground/35 w-4 shrink-0 pt-0.5">
                                {index + 1}
                              </span>
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-foreground line-clamp-1 break-words">
                                  {product.productName}
                                </p>
                                <p className="text-[11px] text-foreground/45 tabular-nums mt-0.5">
                                  {product.totalQuantitySold} sold · {format(product.price)}
                                </p>
                              </div>
                            </div>
                            <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                              {format(product.totalRevenue)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </AdminPanel>
                </section>

                <section id="dash-revenue" className="min-w-0">
                  <div className="flex items-baseline justify-between gap-2 mb-3">
                    <SectionLabel>Recent revenue</SectionLabel>
                    <span className="text-[11px] text-foreground/40">Last 7 days with data</span>
                  </div>
                  <AdminPanel padded={false}>
                    {recentRevenue.length === 0 ? (
                      <p className="px-4 py-6 text-sm text-foreground/50 text-center">No paid revenue in this range.</p>
                    ) : (
                      <ul className="divide-y divide-foreground/8">
                        {recentRevenue.map((row) => (
                          <li
                            key={row.date}
                            className="flex items-center justify-between gap-3 px-4 py-2.5"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-foreground tabular-nums">
                                {row.date ? row.date.slice(0, 10) : '—'}
                              </p>
                              <p className="text-[11px] text-foreground/45 tabular-nums">
                                {row.orderCount} orders
                              </p>
                            </div>
                            <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                              {format(row.revenue)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </AdminPanel>
                </section>
              </div>
            </div>
          )}
        </AdminPage>
      </AdminShell>
    </>
  );
}
