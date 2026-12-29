import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { PlatformShell } from '@/components/admin/PlatformShell';
import { EmptyState } from '@/components/platform/EmptyState';
import { SEO } from '@/components/SEO';
import { PlatformPageSkeleton } from '@/components/skeletons/AppSkeletons';
import { useAuth } from '@/context/AuthContext';
import { canManagePlatform } from '@/lib/storeAccess';
import { getApiErrorMessage } from '@/lib/apiError';
import { notificationService } from '@/services/notificationService';
import { PlatformUsageRow, platformService } from '@/services/platformService';
import { AdminDataList, AdminMobileCard } from '@/components/admin/AdminDataList';

function UsageBar({ used, max }: { used: number; max?: number | null }) {
  if (max == null || max <= 0) {
    return (
      <span className="text-xs text-foreground/60 tabular-nums">
        {used} / ∞
      </span>
    );
  }
  const pct = Math.min(100, Math.round((used / max) * 100));
  return (
    <div className="min-w-[8rem]">
      <div className="flex justify-between text-xs tabular-nums text-foreground/70 mb-1">
        <span>
          {used} / {max}
        </span>
        <span>{pct}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-foreground/10 overflow-hidden">
        <div
          className={`h-full rounded-full ${pct >= 100 ? 'bg-red-500' : pct >= 80 ? 'bg-amber-500' : 'bg-button'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default function PlatformUsagePage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<PlatformUsageRow[]>([]);
  const [filter, setFilter] = useState<'all' | 'near' | 'over'>('all');

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !canManagePlatform(user)) {
      router.replace(isAuthenticated ? '/' : '/platform/login');
      return;
    }
    platformService
      .listUsage()
      .then(setRows)
      .catch((err) => notificationService.error(getApiErrorMessage(err, 'Failed to load usage')))
      .finally(() => setLoading(false));
  }, [authLoading, isAuthenticated, user, router]);

  const visible = rows.filter((r) => {
    if (filter === 'near') return r.nearLimit;
    if (filter === 'over') return r.overLimit;
    return true;
  });

  if (authLoading || loading) {
    return (
      <PlatformShell>
        <div className="flex justify-center py-24">
          <PlatformPageSkeleton variant="dashboard" />
        </div>
      </PlatformShell>
    );
  }

  return (
    <PlatformShell>
      <SEO title="Usage & limits" noindex />
      <div className="page-shell py-8 max-w-6xl mx-auto px-4 overflow-x-hidden">
        <h1 className="text-3xl font-bold text-foreground mt-2 mb-2">Usage &amp; limits</h1>
        <p className="text-foreground/70 mb-6">
          Products, domains, and themes vs plan caps. Near-limit is ≥80%.
        </p>

        <div className="flex flex-wrap gap-2 mb-6">
          {(['all', 'near', 'over'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`touch-manipulation rounded-xl px-3 py-2 text-sm font-semibold ${
                filter === f
                  ? 'bg-button text-button-text'
                  : 'border border-foreground/20 text-foreground/80'
              }`}
            >
              {f === 'all' ? 'All' : f === 'near' ? 'Near limit' : 'Over limit'}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <EmptyState title="No tenants match" description="Try another filter or provision a store." />
        ) : (
          <AdminDataList
            mobile={visible.map((r) => (
              <AdminMobileCard key={r.tenantId}>
                <div className="space-y-3 min-w-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                    <Link
                      href="/platform/tenants"
                      className="font-semibold text-button break-words min-w-0"
                    >
                      {r.storeName || r.tenantName}
                    </Link>
                    {r.overLimit ? (
                      <span className="text-xs font-semibold text-red-700 shrink-0">Over</span>
                    ) : r.nearLimit ? (
                      <span className="text-xs font-semibold text-amber-700 shrink-0">Near limit</span>
                    ) : (
                      <span className="text-xs text-foreground/50 shrink-0">OK</span>
                    )}
                  </div>
                  <p className="text-xs text-foreground/55">{r.planName}</p>
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-foreground/50">Products · </span>
                      <UsageBar used={r.productCount} max={r.maxProducts} />
                    </div>
                    <div>
                      <span className="text-foreground/50">Domains · </span>
                      <UsageBar used={r.domainCount} max={r.maxDomains} />
                    </div>
                    <div>
                      <span className="text-foreground/50">Seats · </span>
                      <UsageBar used={r.seatCount ?? 0} max={r.maxSeats} />
                    </div>
                  </div>
                  <p className="text-sm tabular-nums text-foreground/70">
                    Fees 30d: ₹{(r.feeAccrued30d ?? 0).toLocaleString()}
                    {(r.unpaidInvoiceCount ?? 0) > 0 ? (
                      <span className="text-xs text-amber-700"> · {r.unpaidInvoiceCount} unpaid</span>
                    ) : null}
                  </p>
                </div>
              </AdminMobileCard>
            ))}
            desktop={
              <table className="min-w-full text-sm text-left">
                <thead className="bg-foreground/5 text-foreground/60">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Tenant</th>
                    <th className="px-4 py-3 font-semibold">Plan</th>
                    <th className="px-4 py-3 font-semibold">Products</th>
                    <th className="px-4 py-3 font-semibold">Domains</th>
                    <th className="px-4 py-3 font-semibold">Seats</th>
                    <th className="px-4 py-3 font-semibold">SMS 30d</th>
                    <th className="px-4 py-3 font-semibold">Fees 30d</th>
                    <th className="px-4 py-3 font-semibold">Flags</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((r) => (
                    <tr key={r.tenantId} className="border-t border-foreground/10">
                      <td className="px-4 py-3 break-words">
                        <Link href="/platform/tenants" className="font-semibold text-button">
                          {r.storeName || r.tenantName}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-foreground/70">{r.planName}</td>
                      <td className="px-4 py-3">
                        <UsageBar used={r.productCount} max={r.maxProducts} />
                      </td>
                      <td className="px-4 py-3">
                        <UsageBar used={r.domainCount} max={r.maxDomains} />
                      </td>
                      <td className="px-4 py-3">
                        <UsageBar used={r.seatCount ?? 0} max={r.maxSeats} />
                      </td>
                      <td className="px-4 py-3">
                        <UsageBar used={r.smsSent30d ?? 0} max={r.smsCreditsLimit} />
                      </td>
                      <td className="px-4 py-3 tabular-nums text-foreground/70">
                        ₹{(r.feeAccrued30d ?? 0).toLocaleString()}
                        {(r.unpaidInvoiceCount ?? 0) > 0 ? (
                          <div className="text-xs text-amber-700">{r.unpaidInvoiceCount} unpaid</div>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        {r.overLimit ? (
                          <span className="text-xs font-semibold text-red-700">Over</span>
                        ) : r.nearLimit ? (
                          <span className="text-xs font-semibold text-amber-700">Near / dunning</span>
                        ) : (
                          <span className="text-xs text-foreground/50">OK</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            }
          />
        )}
      </div>
    </PlatformShell>
  );
}
