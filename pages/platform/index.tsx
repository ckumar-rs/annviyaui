import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { PlatformShell } from '@/components/admin/PlatformShell';
import { SEO } from '@/components/SEO';
import { PlatformPageSkeleton } from '@/components/skeletons/AppSkeletons';
import {
  PlatformPage,
  PlatformPanel,
  PlatformStat,
  SectionLabel,
} from '@/components/platform/ui';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import Link from 'next/link';
import {
  Building2,
  Inbox,
  LifeBuoy,
  Plus,
  Receipt,
  TrendingUp,
} from '@/components/platform/icons';
import { useAuth } from '@/context/AuthContext';
import { canManagePlatform } from '@/lib/storeAccess';
import { notificationService } from '@/services/notificationService';
import { PlatformOverview, platformService } from '@/services/platformService';
import { getApiErrorMessage } from '@/lib/apiError';
import { adminGridScrollClassName, adminStatGridClassName } from '@/lib/adminFormStyles';

export default function PlatformOverviewPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<PlatformOverview | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !canManagePlatform(user)) {
      router.replace(isAuthenticated ? '/' : '/platform/login');
      return;
    }
    platformService
      .getOverview()
      .then(setOverview)
      .catch((err) => notificationService.error(getApiErrorMessage(err, 'Failed to load overview')))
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

  if (!overview) {
    return (
      <PlatformShell>
        <PlatformPage>
          <Text type="supporting" as="p" display="block">
            Overview unavailable.
          </Text>
        </PlatformPage>
      </PlatformShell>
    );
  }

  return (
    <PlatformShell>
      <SEO title="Platform overview" noindex />
      <PlatformPage>
        <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <VStack gap={1} className="min-w-0">
            <Heading level={1}>Overview</Heading>
            <Text type="supporting" as="p" display="block">
              Create stores, clear ops, and watch GMV — merchants configure their own admin after invite.
            </Text>
          </VStack>
          <HStack gap={2} wrap="wrap" className="shrink-0">
            <Button
              label="Ops inbox"
              variant="primary"
              href="/platform/ops"
              as={Link}
              icon={<Inbox className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />}
            />
            <Button
              label="Create store"
              variant="secondary"
              href="/platform/tenants"
              as={Link}
              icon={<Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />}
            />
          </HStack>
        </header>

        <div className={`${adminStatGridClassName} gap-2.5 mb-6`}>
          <PlatformStat
            label="Tenants"
            icon={Building2}
            value={String(overview.tenantCount)}
            hint={`${overview.activeTenantCount} active · ${overview.suspendedTenantCount} suspended`}
            href="/platform/tenants?status=Active"
            tone="ok"
          />
          <PlatformStat
            label="GMV (30d)"
            icon={TrendingUp}
            value={`₹${overview.gmv30d.toLocaleString()}`}
            hint={`${overview.orderCount30d} orders`}
            href="/platform/revenue"
          />
          <PlatformStat
            label="Unpaid invoices"
            icon={Receipt}
            value={String(overview.unpaidInvoiceCount ?? 0)}
            hint={
              overview.nearLimitTenantCount
                ? `${overview.nearLimitTenantCount} near plan limits`
                : 'Collections'
            }
            href="/platform/invoices"
            tone={(overview.unpaidInvoiceCount ?? 0) > 0 ? 'warn' : 'default'}
          />
          <PlatformStat
            label="Open tickets"
            icon={LifeBuoy}
            value={String(overview.openTicketCount)}
            hint={
              overview.pendingTlsDomainCount
                ? `${overview.pendingTlsDomainCount} TLS pending`
                : undefined
            }
            href="/platform/support"
            tone={overview.openTicketCount > 0 ? 'warn' : 'default'}
          />
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-foreground/55 mb-8">
          <Link href="/platform/health" className="font-medium text-foreground/70 hover:text-button underline-offset-2 hover:underline">
            System health
          </Link>
          {overview.pendingTlsDomainCount > 0 ? (
            <Link href="/platform/domains" className="font-medium text-amber-800 hover:underline underline-offset-2">
              {overview.pendingTlsDomainCount} domains awaiting TLS
            </Link>
          ) : null}
          <Link href="/platform/usage" className="hover:text-foreground hover:underline underline-offset-2">
            Usage & limits
          </Link>
          <Link href="/platform/audit" className="hover:text-foreground hover:underline underline-offset-2">
            Audit
          </Link>
          <Link href="/platform/settings" className="hover:text-foreground hover:underline underline-offset-2">
            Settings
          </Link>
        </div>

        {(overview.onboardingFunnel?.length ?? 0) > 0 ? (
          <section className="mb-8">
            <SectionLabel>Onboarding funnel</SectionLabel>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 min-w-0">
              {overview.onboardingFunnel!.map((s) => (
                <Link
                  key={s.step}
                  href={`/platform/tenants?step=${encodeURIComponent(s.step)}`}
                  className="rounded-lg border border-foreground/10 bg-contrast px-3 py-2.5 hover:border-foreground/25 touch-manipulation min-w-0"
                >
                  <p className="text-[11px] text-foreground/45 truncate" title={s.step}>
                    {s.step}
                  </p>
                  <p className="mt-0.5 font-display text-lg font-semibold tabular-nums">{s.count}</p>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {(overview.recentAudit?.length ?? 0) > 0 ? (
          <section className="mb-8">
            <div className="flex items-baseline justify-between gap-2 mb-3">
              <SectionLabel>Recent activity</SectionLabel>
              <Link href="/platform/audit" className="text-xs font-semibold text-foreground/50 hover:text-button">
                View all
              </Link>
            </div>
            <PlatformPanel padded={false}>
              <ul className="divide-y divide-foreground/8">
                {overview.recentAudit!.map((a) => (
                  <li key={a.id} className="px-4 py-2.5 text-sm flex flex-wrap justify-between gap-2">
                    <span className="min-w-0">
                      <span className="font-semibold text-foreground">{a.action}</span>{' '}
                      <span className="text-foreground/50">
                        {a.entityType}
                        {a.entityId ? ` · ${a.entityId.slice(0, 8)}` : ''}
                      </span>
                    </span>
                    <span className="text-[11px] text-foreground/40 shrink-0">
                      {a.actorEmail || 'system'} · {new Date(a.createdAt).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            </PlatformPanel>
          </section>
        ) : null}

        <section>
          <SectionLabel>Top stores by GMV (30d)</SectionLabel>
          {overview.topTenantsByGmv.length === 0 ? (
            <PlatformPanel>
              <p className="text-sm text-foreground/55">No store orders in the last 30 days yet.</p>
            </PlatformPanel>
          ) : (
            <PlatformPanel padded={false} className="overflow-hidden">
              <div className={adminGridScrollClassName}>
              <table className="min-w-full text-sm text-left">
                <thead className="bg-foreground/[0.03] text-[11px] uppercase tracking-wide text-foreground/45">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Store</th>
                    <th className="px-4 py-2.5 font-semibold">Plan</th>
                    <th className="px-4 py-2.5 font-semibold">Orders</th>
                    <th className="px-4 py-2.5 font-semibold">GMV</th>
                    <th className="px-4 py-2.5 font-semibold">Fees</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.topTenantsByGmv.map((row) => (
                    <tr key={row.tenantId} className="border-t border-foreground/8 hover:bg-foreground/[0.02]">
                      <td className="px-4 py-2.5 break-words max-w-[14rem]">
                        <Link
                          href={`/platform/tenants/${row.tenantId}`}
                          className="font-medium text-foreground hover:text-button"
                        >
                          {row.storeName || row.tenantName}
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 text-foreground/60">{row.planName || '—'}</td>
                      <td className="px-4 py-2.5 tabular-nums">{row.orderCount30d}</td>
                      <td className="px-4 py-2.5 tabular-nums font-medium">
                        ₹{row.gmv30d.toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5 tabular-nums text-foreground/60">
                        ₹{row.feeAccrued30d.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </PlatformPanel>
          )}
        </section>
      </PlatformPage>
    </PlatformShell>
  );
}
