import { useEffect, useState } from 'react';
import Link from 'next/link';
import { platformService, type OnboardingProgress, type StoreDomain } from '@/services/platformService';
import { billingService, type BillingSummary } from '@/services/billingService';
import { productService } from '@/services/productService';
import { storeSettingsService } from '@/services/storeSettingsService';
import { analyticsService } from '@/services/analyticsService';
import { AdminPanel } from '@/components/admin/ui';
import { ArrowRight, CheckCircle2, Circle, Rocket } from '@/components/platform/icons';

type CheckItem = {
  id: string;
  label: string;
  done: boolean;
  href: string;
  hint?: string;
};

export function GoLiveChecklist() {
  const [items, setItems] = useState<CheckItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [progress, billing, products, domains, storefront, stats] = await Promise.all([
          platformService.getProgress().catch(() => null as OnboardingProgress | null),
          billingService.getCurrent().catch(() => null as BillingSummary | null),
          productService
            .getAll({ pageSize: 1 })
            .then((r) => {
              if (Array.isArray(r)) return r.length;
              return Number(r.totalCount ?? r.products?.length ?? 0);
            })
            .catch(() => 0),
          platformService.listDomains().catch(() => [] as StoreDomain[]),
          storeSettingsService.getStorefront().catch(() => null),
          analyticsService.getDashboardStats().catch(() => null),
        ]);

        if (cancelled) return;

        const sub = billing?.subscription;
        const planOk =
          !!progress?.subscriptionActive ||
          (!!sub &&
            (sub.status === 'Active' || sub.status === 'Trialing') &&
            !!sub.planId);
        const planOkSoft =
          planOk || (!!sub && (sub.status === 'Active' || sub.status === 'Trialing'));
        const isPublished = progress?.step === 'Published';
        const hasDomain = domains.some(
          (d) => d.verificationStatus === 'Verified' || d.status === 'Active'
        );
        const customTlsReady = domains.some(
          (d) => d.domainType === 'CustomDomain' && d.tlsStatus === 'Ready'
        );
        const paymentsOk = !!(storefront?.cardEnabled || storefront?.codEnabled);
        const hasProducts = products > 0;
        const productLimit = billing?.subscription?.entitlements?.find((e) => e.featureKey === 'max_products');
        const productUsed = productLimit?.used ?? products;
        const overProductLimit =
          productLimit?.limitValue != null && productUsed > productLimit.limitValue;
        const hasOrders = (stats?.totalOrders ?? 0) > 0;

        setItems([
          {
            id: 'plan',
            label: 'Activate a plan',
            done: planOkSoft,
            href: '/admin/billing',
            hint: sub ? `${sub.planName} · ${sub.status}` : 'Open billing',
          },
          {
            id: 'products',
            label: 'Add at least one product',
            done: hasProducts && !overProductLimit,
            href: overProductLimit ? '/admin/billing' : '/admin/products/new',
            hint: overProductLimit
              ? `${productUsed} products · plan allows ${productLimit?.limitValue}`
              : hasProducts
                ? `${products}+ in catalog`
                : undefined,
          },
          {
            id: 'payments',
            label: 'Enable checkout (card or COD)',
            done: paymentsOk,
            href: '/admin/settings',
            hint: paymentsOk
              ? storefront?.cardEnabled
                ? 'Card on'
                : 'COD on'
              : 'Configure in settings',
          },
          {
            id: 'publish',
            label: 'Publish the store',
            done: isPublished,
            href: '/onboarding',
            hint: progress?.step ? `Step: ${progress.step}` : undefined,
          },
          {
            id: 'domain',
            label: 'Domain verified',
            done: hasDomain,
            href: '/onboarding',
            hint: customTlsReady
              ? 'Custom domain TLS ready'
              : hasDomain
                ? 'Hostname active'
                : 'Add / verify domain',
          },
          {
            id: 'order',
            label: 'First order received',
            done: hasOrders,
            href: '/admin/orders',
            hint: hasOrders ? `${stats?.totalOrders} orders` : 'Place a test order',
          },
        ]);
      } catch {
        if (!cancelled) setError('Could not load go-live checklist.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <AdminPanel className="mb-6">
        <p className="text-sm text-foreground/70">{error}</p>
      </AdminPanel>
    );
  }

  if (!items) {
    return null;
  }

  const doneCount = items.filter((i) => i.done).length;
  const pct = Math.round((doneCount / items.length) * 100);

  if (doneCount === items.length) {
    return (
      <AdminPanel className="mb-6 border-emerald-500/25 bg-emerald-500/5">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden />
          <div>
            <p className="text-sm font-semibold text-foreground">Store is go-live ready</p>
            <p className="mt-1 text-sm text-foreground/60 leading-relaxed">
              Plan, catalog, payments, publish, domain, and orders look good.
            </p>
          </div>
        </div>
      </AdminPanel>
    );
  }

  return (
    <AdminPanel className="mb-6" padded={false}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-foreground/8 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2 min-w-0">
          <Rocket className="h-4 w-4 text-button shrink-0" strokeWidth={1.75} aria-hidden />
          <h2 className="text-sm font-semibold text-foreground tracking-tight">Go-live checklist</h2>
        </div>
        <p className="text-xs font-medium tabular-nums text-foreground/50">
          {doneCount}/{items.length} · {pct}%
        </p>
      </div>
      <div className="h-1 bg-foreground/5">
        <div
          className="h-full bg-button transition-[width] duration-300"
          style={{ width: `${pct}%` }}
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>
      <ul className="divide-y divide-foreground/6">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex min-w-0 flex-col gap-1.5 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
          >
            <div className="min-w-0 flex items-start gap-2.5">
              {item.done ? (
                <CheckCircle2
                  className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5"
                  strokeWidth={1.75}
                  aria-hidden
                />
              ) : (
                <Circle
                  className="h-4 w-4 text-foreground/25 shrink-0 mt-0.5"
                  strokeWidth={1.75}
                  aria-hidden
                />
              )}
              <div className="min-w-0">
                <p
                  className={`text-sm font-medium ${
                    item.done ? 'text-foreground/55' : 'text-foreground'
                  }`}
                >
                  {item.label}
                </p>
                {item.hint ? (
                  <p className="text-xs text-foreground/50 break-words mt-0.5">{item.hint}</p>
                ) : null}
              </div>
            </div>
            {!item.done ? (
              <Link
                href={item.href}
                className="touch-manipulation shrink-0 inline-flex items-center gap-1 self-end sm:self-auto text-xs font-semibold text-button hover:opacity-90"
              >
                Fix
                <ArrowRight className="h-3 w-3" strokeWidth={2} aria-hidden />
              </Link>
            ) : null}
          </li>
        ))}
      </ul>
    </AdminPanel>
  );
}
