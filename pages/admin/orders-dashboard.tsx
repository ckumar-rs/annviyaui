import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  AdminLinkBtn,
  AdminPage,
  AdminPanel,
} from '@/components/admin/ui';
import { useAuth } from '@/context/AuthContext';
import { canManageStore } from '@/lib/storeAccess';
import { SEO } from '@/components/SEO';
import { EmptyState } from '@/components/EmptyState';
import {
  analyticsService,
  DashboardStats,
  OrdersSummary,
  TimeSeriesData,
} from '@/services/analyticsService';
import { notificationService } from '@/services/notificationService';
import { AdminDashboardSkeleton } from '@/components/skeletons/AppSkeletons';
import { ChartCard } from '@/components/ChartCard';
import { ORDER_STATUS_DISPLAY_ORDER } from '@/utils/colorUtils';
import { adminDashboardHref } from '@/lib/adminDashboard';
import { useCurrency } from '@/context/CurrencyContext';
import {
  ArrowLeft,
  CheckCircle2,
  ShoppingBag,
  TrendingUp,
  X,
} from '@/components/platform/icons';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';

/**
 * Orders analytics — composition inspired by Astryx `dashboard` + `dashboard-comparison`
 * (filter band → headline tiles → charts → tables), built by hand for Tillwise.
 * No Astryx scaffold; React 18 / AdminShell / Tailwind.
 */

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
type SeriesKey = 'orders' | 'completed' | 'revenue' | 'aov';

interface DateFilters {
  startDate: string;
  endDate: string;
  groupBy: GroupBy;
}

const SERIES: Record<
  SeriesKey,
  {
    title: string;
    dataKey: string;
    color: string;
    accentGradient: string;
    type: 'line' | 'bar';
    formatValue?: (value: number) => string;
  }
> = {
  orders: {
    title: 'Orders over time',
    dataKey: 'totalOrders',
    color: '#1a4334',
    accentGradient: 'from-teal-400 via-teal-500 to-teal-600',
    type: 'line',
  },
  completed: {
    title: 'Completed over time',
    dataKey: 'completedOrders',
    color: '#16a34a',
    accentGradient: 'from-green-400 via-green-500 to-green-600',
    type: 'line',
  },
  revenue: {
    title: 'Order revenue',
    dataKey: 'totalRevenue',
    color: '#1a4334',
    accentGradient: 'from-teal-400 via-teal-500 to-teal-600',
    type: 'line',
  },
  aov: {
    title: 'Average order value',
    dataKey: 'averageOrderValue',
    color: '#059669',
    accentGradient: 'from-emerald-400 via-emerald-500 to-emerald-600',
    type: 'line',
  },
};

/** Fulfillment river — creative status narrative for store ops. */
const PIPELINE = ['Pending', 'Paid', 'Packed', 'Processing', 'Completed'] as const;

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

function sparkPath(values: number[], width = 72, height = 28): string {
  if (values.length === 0) return '';
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = Math.max(max - min, 1);
  return values
    .map((v, i) => {
      const x = values.length === 1 ? width / 2 : (i / (values.length - 1)) * width;
      const y = height - ((v - min) / span) * (height - 2) - 1;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
}

function MetricTile({
  label,
  value,
  hint,
  spark,
  active,
  onSelect,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  spark: number[];
  active: boolean;
  onSelect: () => void;
  tone?: 'ok' | 'default';
}) {
  const path = sparkPath(spark);
  return (
    <button
      type="button"
      onClick={onSelect}
      className="touch-manipulation w-full min-w-0 text-left bg-transparent border-0 p-0"
    >
      <Card
        padding={3}
        elevation={active ? 'low' : 'none'}
        className={`group w-full transition-colors ${
          active
            ? 'ring-2 ring-button/25'
            : tone === 'ok'
              ? 'border-emerald-500/25'
              : undefined
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <Text type="label" size="2xs" as="span" display="block" color="secondary">
            {label}
          </Text>
          {path ? (
            <svg
              width="72"
              height="28"
              viewBox="0 0 72 28"
              className="shrink-0 opacity-80 group-hover:opacity-100"
              aria-hidden
            >
              <path
                d={path}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-button"
              />
            </svg>
          ) : null}
        </div>
        <Text
          type="display-3"
          as="p"
          display="block"
          weight="semibold"
          className="mt-1.5 tabular-nums"
        >
          {value}
        </Text>
        {hint ? (
          <Text type="supporting" as="p" display="block" className="mt-1">
            {hint}
          </Text>
        ) : null}
      </Card>
    </button>
  );
}

export default function OrdersDashboardPage() {
  const { format } = useCurrency();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats>(EMPTY_STATS);
  const [ordersSummary, setOrdersSummary] = useState<OrdersSummary>(EMPTY_ORDERS_SUMMARY);
  const [timeSeriesData, setTimeSeriesData] = useState<TimeSeriesData[]>([]);
  const [appliedFilters, setAppliedFilters] = useState<DateFilters>(defaultDateFilters);
  const [draftFilters, setDraftFilters] = useState<DateFilters>(defaultDateFilters);
  const [showDateFilters, setShowDateFilters] = useState(false);
  const [activePreset, setActivePreset] = useState<DatePreset>('last30');
  const [activeSeriesKey, setActiveSeriesKey] = useState<SeriesKey>('orders');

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

  const fetchData = useCallback(async () => {
    setRefreshing(true);
    setLoadError(null);
    try {
      const { startDate, endDate, groupBy } = appliedFilters;
      const results = await Promise.allSettled([
        analyticsService.getDashboardStats(startDate, endDate),
        analyticsService.getOrdersSummary(startDate, endDate),
        analyticsService.getTimeSeriesData(startDate, endDate, groupBy),
      ]);
      const [statsResult, summaryResult, timeSeriesResult] = results;
      const errors: string[] = [];

      if (statsResult.status === 'fulfilled') {
        setDashboardStats(statsResult.value);
      } else {
        errors.push('order metrics');
        setDashboardStats({ ...EMPTY_STATS, period: { startDate, endDate } });
      }

      if (summaryResult.status === 'fulfilled') {
        setOrdersSummary(summaryResult.value);
      } else {
        errors.push('status breakdown');
        setOrdersSummary({ ...EMPTY_ORDERS_SUMMARY, period: { startDate, endDate } });
      }

      if (timeSeriesResult.status === 'fulfilled') {
        setTimeSeriesData(timeSeriesResult.value);
      } else {
        errors.push('order chart');
        setTimeSeriesData([]);
      }

      if (errors.length > 0) {
        const message = `Could not load: ${errors.join(', ')}.`;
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
      router.push('/login?redirect=' + encodeURIComponent('/admin/orders-dashboard'));
      return;
    }
    if (!canManageStore(user)) {
      router.replace('/');
      return;
    }
    fetchData();
  }, [authLoading, isAuthenticated, user?.id, user?.role, fetchData, router]);

  const chartData = useMemo(() => {
    const normalizePoint = (item: TimeSeriesData | Record<string, unknown>) => ({
      date: String((item as TimeSeriesData).date ?? (item as Record<string, unknown>).Date ?? ''),
      totalOrders: Number(
        (item as TimeSeriesData).totalOrders ?? (item as Record<string, unknown>).TotalOrders ?? 0
      ),
      completedOrders: Number(
        (item as TimeSeriesData).completedOrders ??
          (item as Record<string, unknown>).CompletedOrders ??
          0
      ),
      totalRevenue: Number(
        (item as TimeSeriesData).totalRevenue ?? (item as Record<string, unknown>).TotalRevenue ?? 0
      ),
      averageOrderValue: Number(
        (item as TimeSeriesData).averageOrderValue ??
          (item as Record<string, unknown>).AverageOrderValue ??
          0
      ),
    });

    if (timeSeriesData.length > 0) return timeSeriesData.map(normalizePoint);

    if (dashboardStats.totalOrders > 0 || dashboardStats.totalRevenue > 0) {
      return [
        normalizePoint({
          date: appliedFilters.endDate,
          totalOrders: dashboardStats.totalOrders,
          completedOrders: dashboardStats.completedOrders,
          totalRevenue: dashboardStats.totalRevenue,
          averageOrderValue: dashboardStats.averageOrderValue,
        }),
      ];
    }
    return [];
  }, [timeSeriesData, dashboardStats, appliedFilters.endDate]);

  const sparks = useMemo(() => {
    const slice = chartData.slice(-14);
    return {
      orders: slice.map((d) => d.totalOrders),
      completed: slice.map((d) => d.completedOrders),
      revenue: slice.map((d) => d.totalRevenue),
      aov: slice.map((d) => d.averageOrderValue),
    };
  }, [chartData]);

  const statusMap = useMemo(() => {
    const map = new Map(ordersSummary.byStatus.map((s) => [s.status, s]));
    return map;
  }, [ordersSummary.byStatus]);

  const statusRows = useMemo(() => {
    const known = ORDER_STATUS_DISPLAY_ORDER.map((status) => ({
      status,
      count: statusMap.get(status)?.count ?? 0,
      totalAmount: statusMap.get(status)?.totalAmount ?? 0,
    }));
    const extras = ordersSummary.byStatus
      .filter(
        (item) =>
          !ORDER_STATUS_DISPLAY_ORDER.includes(
            item.status as (typeof ORDER_STATUS_DISPLAY_ORDER)[number]
          )
      )
      .map((item) => ({
        status: item.status,
        count: item.count,
        totalAmount: item.totalAmount,
      }));
    return [...known, ...extras];
  }, [ordersSummary.byStatus, statusMap]);

  const pipelineCounts = useMemo(
    () => PIPELINE.map((status) => statusMap.get(status)?.count ?? 0),
    [statusMap]
  );
  const pipelineTotal = pipelineCounts.reduce((a, b) => a + b, 0) || 1;
  const completionRate =
    dashboardStats.totalOrders > 0
      ? Math.round((dashboardStats.completedOrders / dashboardStats.totalOrders) * 100)
      : 0;

  const statusTotalCount = useMemo(
    () => statusRows.reduce((sum, row) => sum + row.count, 0),
    [statusRows]
  );
  const statusTotalAmount = useMemo(
    () => statusRows.reduce((sum, row) => sum + row.totalAmount, 0),
    [statusRows]
  );

  const activeSeries = {
    ...SERIES[activeSeriesKey],
    formatValue:
      activeSeriesKey === 'revenue' || activeSeriesKey === 'aov'
        ? (v: number) => format(v)
        : SERIES[activeSeriesKey].formatValue,
  };

  if (authLoading) {
    return (
      <AdminShell>
        <AdminDashboardSkeleton />
      </AdminShell>
    );
  }

  if (!isAuthenticated || !canManageStore(user)) return null;

  const presetBtn = (key: DatePreset, label: string) => (
    <Button
      key={key}
      label={label}
      size="sm"
      variant={activePreset === key ? 'primary' : 'ghost'}
      onClick={() => applyPreset(key)}
    />
  );

  return (
    <>
      <SEO title="Orders dashboard - Tillwise" noindex />
      <AdminShell>
        <AdminPage wide>
          <Card
            padding={4}
            className="sticky top-0 z-10 -mx-4 sm:-mx-6 lg:-mx-8 mb-6 border-b border-foreground/10 bg-background/95 backdrop-blur-sm supports-[backdrop-filter]:bg-background/80 rounded-none sm:rounded-none"
          >
            <VStack gap={3}>
              <HStack
                gap={3}
                wrap="wrap"
                justify="between"
                align="end"
                className="px-0 sm:px-2 lg:px-0"
              >
                <VStack gap={1} className="min-w-0 flex-1">
                  <Button
                    label="Dashboard"
                    variant="ghost"
                    size="sm"
                    as={Link}
                    href={adminDashboardHref()}
                    icon={<ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />}
                  />
                  <Heading level={1}>Orders dashboard</Heading>
                  <Text type="supporting" as="p" display="block">
                    Volume, fulfillment river, and value — one range, three bands.
                  </Text>
                </VStack>
                <HStack gap={2} wrap="wrap" align="center" className="shrink-0">
                  <HStack
                    gap={1}
                    wrap="wrap"
                    className="rounded-lg border border-foreground/10 bg-contrast p-0.5"
                  >
                    {presetBtn('today', 'Today')}
                    {presetBtn('last7', '7d')}
                    {presetBtn('last30', '30d')}
                    {presetBtn('last90', '90d')}
                    {presetBtn('custom', 'Custom')}
                  </HStack>
                  <select
                    value={appliedFilters.groupBy}
                    aria-label="Group chart by"
                    onChange={(e) => {
                      const groupBy = e.target.value as GroupBy;
                      setAppliedFilters((prev) => ({ ...prev, groupBy }));
                      setDraftFilters((prev) => ({ ...prev, groupBy }));
                    }}
                    className="rounded-md border border-foreground/15 bg-contrast px-2 py-1.5 text-xs text-foreground"
                  >
                    <option value="day">By day</option>
                    <option value="month">By month</option>
                    <option value="year">By year</option>
                  </select>
                  <Button
                    label="Manage orders"
                    variant="primary"
                    as={Link}
                    href="/admin/orders"
                    icon={<ShoppingBag className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />}
                  />
                </HStack>
              </HStack>
              <Text type="supporting" size="2xs" as="p" display="block" className="tabular-nums">
                {appliedFilters.startDate} → {appliedFilters.endDate}
                {refreshing ? ' · Updating…' : ''}
              </Text>
            </VStack>
          </Card>

          {showDateFilters ? (
            <AdminPanel className="mb-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
                <label className="block min-w-0 flex-1 text-xs font-medium text-foreground/70">
                  Start
                  <input
                    type="date"
                    value={draftFilters.startDate}
                    onChange={(e) =>
                      setDraftFilters((prev) => ({ ...prev, startDate: e.target.value }))
                    }
                    className="mt-1 w-full rounded-md border border-foreground/15 bg-contrast px-3 py-2 text-sm text-foreground"
                  />
                </label>
                <label className="block min-w-0 flex-1 text-xs font-medium text-foreground/70">
                  End
                  <input
                    type="date"
                    value={draftFilters.endDate}
                    onChange={(e) =>
                      setDraftFilters((prev) => ({ ...prev, endDate: e.target.value }))
                    }
                    className="mt-1 w-full rounded-md border border-foreground/15 bg-contrast px-3 py-2 text-sm text-foreground"
                  />
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={applyCustomFilters}
                    className="touch-manipulation rounded-md bg-button px-3 py-2 text-xs font-semibold text-button-text"
                  >
                    Apply
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDateFilters(false)}
                    className="touch-manipulation inline-flex items-center gap-1 rounded-md border border-foreground/15 px-3 py-2 text-xs font-semibold text-foreground/70"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden />
                    Close
                  </button>
                </div>
              </div>
            </AdminPanel>
          ) : null}

          {loadError ? (
            <div
              role="alert"
              className="mb-5 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-800"
            >
              {loadError}
            </div>
          ) : null}

          {initialLoading ? (
            <AdminDashboardSkeleton />
          ) : (
            <div className={`space-y-10 ${refreshing ? 'opacity-60 pointer-events-none' : ''}`}>
              {/* Band 1 — headline tiles with sparklines (dashboard-comparison) */}
              <section aria-labelledby="orders-band-metrics">
                <HStack justify="between" align="center" gap={2} className="mb-3">
                  <Heading level={2} id="orders-band-metrics">
                    Headline
                  </Heading>
                  <Text type="supporting" size="2xs">
                    Tap a tile to drive the chart
                  </Text>
                </HStack>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 min-w-0">
                  <MetricTile
                    label="Orders"
                    value={String(dashboardStats.totalOrders)}
                    hint={`${dashboardStats.pendingOrders} still pending`}
                    spark={sparks.orders}
                    active={activeSeriesKey === 'orders'}
                    onSelect={() => setActiveSeriesKey('orders')}
                  />
                  <MetricTile
                    label="Completed"
                    value={String(dashboardStats.completedOrders)}
                    hint={`${completionRate}% of orders`}
                    spark={sparks.completed}
                    active={activeSeriesKey === 'completed'}
                    onSelect={() => setActiveSeriesKey('completed')}
                    tone="ok"
                  />
                  <MetricTile
                    label="Revenue"
                    value={format(dashboardStats.totalRevenue)}
                    hint="Paid + completed value"
                    spark={sparks.revenue}
                    active={activeSeriesKey === 'revenue'}
                    onSelect={() => setActiveSeriesKey('revenue')}
                    tone="ok"
                  />
                  <MetricTile
                    label="AOV"
                    value={format(dashboardStats.averageOrderValue)}
                    hint="Average order value"
                    spark={sparks.aov}
                    active={activeSeriesKey === 'aov'}
                    onSelect={() => setActiveSeriesKey('aov')}
                  />
                </div>

                <Card padding={4} className="mt-4">
                  <HStack justify="between" align="center" gap={2} wrap="wrap" className="mb-2">
                    <label htmlFor="orders-completion" className="text-xs font-semibold text-foreground/70">
                      Completion rate
                    </label>
                    <Text type="supporting" size="xsm" className="tabular-nums">
                      {dashboardStats.completedOrders} / {dashboardStats.totalOrders || 0}
                    </Text>
                  </HStack>
                  <progress
                    id="orders-completion"
                    max={100}
                    value={completionRate}
                    className="orders-progress w-full h-2.5"
                    aria-label={`Completion rate ${completionRate} percent`}
                  />
                </Card>
              </section>

              {/* Band 2 — fulfillment river + trend chart */}
              <section aria-labelledby="orders-band-flow" className="space-y-4">
                <Heading level={2} id="orders-band-flow">
                  Fulfillment river
                </Heading>
                <Card padding={0} className="overflow-hidden">
                  <ol className="flex flex-col sm:flex-row sm:items-stretch divide-y sm:divide-y-0 sm:divide-x divide-foreground/10">
                    {PIPELINE.map((status, index) => {
                      const count = pipelineCounts[index];
                      const share = Math.round((count / pipelineTotal) * 100);
                      return (
                        <li key={status} className="relative min-w-0 flex-1">
                          <button
                            type="button"
                            className="w-full h-full touch-manipulation px-4 py-4 text-left hover:bg-foreground/[0.03] transition-colors"
                            onClick={() =>
                              router.push(`/admin/orders?status=${encodeURIComponent(status)}`)
                            }
                          >
                            <div className="flex items-center gap-2 mb-2">
                              <span
                                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-button/10 text-[11px] font-bold tabular-nums text-button"
                                aria-hidden
                              >
                                {index + 1}
                              </span>
                              <span className="text-xs font-semibold uppercase tracking-wide text-foreground/55">
                                {status}
                              </span>
                            </div>
                            <p className="font-display text-2xl font-semibold tabular-nums text-foreground">
                              {count}
                            </p>
                            <div
                              className="mt-3 h-1.5 rounded-full bg-foreground/8 overflow-clip"
                              aria-hidden
                            >
                              <div
                                className="h-full rounded-full bg-button motion-safe:transition-[width] motion-safe:duration-300"
                                style={{ width: `${share}%` }}
                              />
                            </div>
                            <p className="mt-1.5 text-[11px] tabular-nums text-foreground/40">
                              {share}% of pipeline
                            </p>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </Card>

                <Card padding={4} className="min-w-0">
                  <HStack justify="between" align="center" gap={2} className="mb-2">
                    <Heading level={3}>{activeSeries.title}</Heading>
                    <HStack gap={1} align="center">
                      <TrendingUp className="h-3 w-3 text-foreground/45" aria-hidden />
                      <Text type="supporting" size="2xs">
                        Range trend
                      </Text>
                    </HStack>
                  </HStack>
                  {chartData.length === 0 ? (
                    <EmptyState
                      variant="orders"
                      title="No order chart data yet"
                      description="Place a test order or widen the date range."
                      action={{ label: 'Manage orders', href: '/admin/orders' }}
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
                </Card>
              </section>

              {/* Band 3 — supporting table */}
              <section aria-labelledby="orders-by-status-caption">
                <HStack justify="between" align="center" gap={2} className="mb-3">
                  <Heading level={2} id="orders-by-status-caption">
                    Status ledger
                  </Heading>
                  <AdminLinkBtn href="/admin/orders" variant="ghost" className="!py-1 !px-2 text-xs">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                    Open list
                  </AdminLinkBtn>
                </HStack>
                <AdminPanel padded={false} className="min-w-0 overflow-hidden">
                  {statusTotalCount === 0 ? (
                    <p className="px-4 py-6 text-sm text-foreground/50 text-center">
                      No orders in this range.
                    </p>
                  ) : (
                    <div
                      tabIndex={0}
                      role="region"
                      aria-labelledby="orders-by-status-caption"
                      className="max-h-[min(28rem,70vh)] max-w-full overflow-auto"
                    >
                      <table className="w-full min-w-[28rem] border-separate border-spacing-0 text-sm">
                        <caption className="sr-only">
                          Order counts and amounts by fulfillment status
                        </caption>
                        <thead className="sticky top-0 z-[1] bg-contrast">
                          <tr className="border-b border-foreground/10 text-left text-[11px] uppercase tracking-wide text-foreground/45">
                            <th scope="col" className="px-4 py-2.5 font-semibold">
                              Status
                            </th>
                            <th scope="col" className="px-4 py-2.5 font-semibold text-right">
                              Orders
                            </th>
                            <th scope="col" className="px-4 py-2.5 font-semibold text-right">
                              Amount
                            </th>
                            <th scope="col" className="px-4 py-2.5 font-semibold text-right">
                              Share
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {statusRows.map((row) => {
                            const share =
                              statusTotalCount > 0
                                ? Math.round((row.count / statusTotalCount) * 100)
                                : 0;
                            return (
                              <tr
                                key={row.status}
                                className="border-b border-foreground/8 last:border-0 hover:bg-foreground/[0.03]"
                              >
                                <th
                                  scope="row"
                                  className="sticky left-0 bg-contrast px-4 py-2.5 text-left font-medium text-foreground"
                                >
                                  <button
                                    type="button"
                                    className="touch-manipulation text-left hover:text-button"
                                    onClick={() =>
                                      router.push(
                                        `/admin/orders?status=${encodeURIComponent(row.status)}`
                                      )
                                    }
                                  >
                                    {row.status}
                                  </button>
                                </th>
                                <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-foreground">
                                  {row.count}
                                </td>
                                <td className="px-4 py-2.5 text-right tabular-nums text-foreground/70">
                                  {format(row.totalAmount)}
                                </td>
                                <td className="px-4 py-2.5 text-right tabular-nums text-foreground/45">
                                  {share}%
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                        <tfoot className="sticky bottom-0 bg-contrast">
                          <tr className="border-t border-foreground/10 text-sm font-semibold">
                            <th
                              scope="row"
                              className="sticky left-0 bg-contrast px-4 py-2.5 text-left"
                            >
                              Total
                            </th>
                            <td className="px-4 py-2.5 text-right tabular-nums">
                              {statusTotalCount}
                            </td>
                            <td className="px-4 py-2.5 text-right tabular-nums">
                              {format(statusTotalAmount)}
                            </td>
                            <td className="px-4 py-2.5 text-right tabular-nums text-foreground/45">
                              100%
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  )}
                </AdminPanel>
              </section>
            </div>
          )}
        </AdminPage>
      </AdminShell>

      <style jsx global>{`
        .orders-progress {
          appearance: none;
          border: 0 solid;
          overflow: clip;
          border-radius: 9999px;
          background: color-mix(in srgb, var(--foreground, #0f172a) 8%, transparent);
          accent-color: #1a4334;
        }
        .orders-progress::-webkit-progress-bar {
          background: transparent;
        }
        .orders-progress::-webkit-progress-value {
          background: #1a4334;
          border-radius: 9999px;
          transition: inline-size 0.3s;
        }
        .orders-progress::-moz-progress-bar {
          background: #1a4334;
          border-radius: 9999px;
        }
        @media (prefers-reduced-motion: reduce) {
          .orders-progress::-webkit-progress-value {
            transition: none;
          }
        }
      `}</style>
    </>
  );
}
