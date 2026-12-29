import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { PlatformShell } from '@/components/admin/PlatformShell';
import { SEO } from '@/components/SEO';
import { PlatformPageSkeleton } from '@/components/skeletons/AppSkeletons';
import { useAuth } from '@/context/AuthContext';
import { canManagePlatform } from '@/lib/storeAccess';
import { notificationService } from '@/services/notificationService';
import { PlatformRevenue, platformService } from '@/services/platformService';
import { getApiErrorMessage } from '@/lib/apiError';
import { AdminDataList, AdminMobileCard } from '@/components/admin/AdminDataList';
import { adminStatGridClassName } from '@/lib/adminFormStyles';

export default function PlatformRevenuePage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [revenue, setRevenue] = useState<PlatformRevenue | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !canManagePlatform(user)) {
      router.replace(isAuthenticated ? '/' : '/platform/login');
      return;
    }
    platformService
      .getRevenue()
      .then(setRevenue)
      .catch((err) => notificationService.error(getApiErrorMessage(err, 'Failed to load revenue')))
      .finally(() => setLoading(false));
  }, [authLoading, isAuthenticated, user, router]);

  if (authLoading || loading) {
    return (
      <PlatformShell>
        <div className="flex justify-center py-24">
          <PlatformPageSkeleton variant="dashboard" />
        </div>
      </PlatformShell>
    );
  }

  if (!revenue) {
    return (
      <PlatformShell>
        <div className="page-shell py-8 px-4 text-foreground/70">Revenue data unavailable.</div>
      </PlatformShell>
    );
  }

  const maxDaily = Math.max(1, ...revenue.dailyGmv.map((d) => d.gmv));

  return (
    <PlatformShell>
      <SEO title="Platform revenue" noindex />
      <div className="page-shell py-8 max-w-6xl mx-auto px-4 overflow-x-hidden">
        <h1 className="text-3xl font-bold text-foreground mt-2 mb-2">Revenue</h1>
        <p className="text-foreground/70 mb-8">
          Store GMV, subscription MRR, and accrued platform fees across tenants.
        </p>

        <div className={`${adminStatGridClassName} mb-8`}>
          {[
            {
              label: 'GMV (30d)',
              value: `₹${revenue.gmv30d.toLocaleString()}`,
              hint: `${revenue.orderCount30d} orders`,
            },
            {
              label: 'GMV (all time)',
              value: `₹${revenue.gmvAllTime.toLocaleString()}`,
              hint: `${revenue.orderCountAllTime} orders`,
            },
            {
              label: 'Subscription MRR',
              value: `₹${revenue.subscriptionMrr.toLocaleString()}`,
              hint: 'Active plan monthly prices',
            },
            {
              label: 'Fees accrued (30d)',
              value: `₹${revenue.platformFeeAccrued30d.toLocaleString()}`,
              hint: 'From fee ledger',
            },
          ].map((card) => (
            <div
              key={card.label}
              className="rounded-2xl border border-foreground/10 bg-contrast p-4 shadow-sm"
            >
              <p className="text-xs uppercase tracking-wide text-foreground/50">{card.label}</p>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">{card.value}</p>
              <p className="mt-1 text-xs text-foreground/55">{card.hint}</p>
            </div>
          ))}
        </div>

        <section className="mb-8">
          <h2 className="text-lg font-semibold text-foreground mb-3">Daily GMV (30d)</h2>
          {revenue.dailyGmv.length === 0 ? (
            <div className="rounded-2xl border border-foreground/10 bg-contrast p-6 text-foreground/60">
              No paid store volume in the last 30 days.
            </div>
          ) : (
            <div className="rounded-2xl border border-foreground/10 bg-contrast p-4">
              <div className="flex items-end gap-1 h-36 overflow-x-auto">
                {revenue.dailyGmv.map((d) => (
                  <div
                    key={d.day}
                    className="flex min-w-[10px] flex-1 flex-col items-center justify-end gap-1"
                    title={`${new Date(d.day).toLocaleDateString()}: ₹${d.gmv.toLocaleString()} (${d.orderCount})`}
                  >
                    <div
                      className="w-full rounded-t bg-button/80"
                      style={{ height: `${Math.max(4, (d.gmv / maxDaily) * 100)}%` }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section>
          <div className="flex items-baseline justify-between gap-3 mb-3">
            <h2 className="text-lg font-semibold text-foreground">By tenant (30d)</h2>
            <Link href="/platform/tenants" className="text-sm font-semibold text-button">
              Manage tenants
            </Link>
          </div>
          {revenue.byTenant.length === 0 ? (
            <div className="rounded-2xl border border-foreground/10 bg-contrast p-6 text-foreground/60">
              No tenant revenue yet.
            </div>
          ) : (
            <AdminDataList
              mobile={revenue.byTenant.map((row) => (
                <AdminMobileCard key={row.tenantId}>
                  <p className="font-semibold text-foreground break-words">
                    {row.storeName || row.tenantName}
                  </p>
                  <p className="text-xs text-foreground/55 mt-0.5">{row.planName || '—'}</p>
                  <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
                    <span className="tabular-nums">{row.orderCount30d} orders</span>
                    <span className="tabular-nums font-medium">₹{row.gmv30d.toLocaleString()}</span>
                  </div>
                  <p className="text-xs text-foreground/60 tabular-nums mt-1">
                    Fees ₹{row.feeAccrued30d.toLocaleString()}
                  </p>
                </AdminMobileCard>
              ))}
              desktop={
                <table className="min-w-full text-sm text-left">
                  <thead className="bg-foreground/5 text-foreground/60">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Store</th>
                      <th className="px-4 py-3 font-semibold">Plan</th>
                      <th className="px-4 py-3 font-semibold">Orders</th>
                      <th className="px-4 py-3 font-semibold">GMV</th>
                      <th className="px-4 py-3 font-semibold">Fees</th>
                    </tr>
                  </thead>
                  <tbody>
                    {revenue.byTenant.map((row) => (
                      <tr key={row.tenantId} className="border-t border-foreground/10">
                        <td className="px-4 py-3 text-foreground break-words">
                          {row.storeName || row.tenantName}
                        </td>
                        <td className="px-4 py-3 text-foreground/70">{row.planName || '—'}</td>
                        <td className="px-4 py-3 tabular-nums">{row.orderCount30d}</td>
                        <td className="px-4 py-3 tabular-nums">₹{row.gmv30d.toLocaleString()}</td>
                        <td className="px-4 py-3 tabular-nums">₹{row.feeAccrued30d.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              }
            />
          )}
        </section>
      </div>
    </PlatformShell>
  );
}
