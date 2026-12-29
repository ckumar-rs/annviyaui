import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { AdminShell } from '@/components/admin/AdminShell';
import { SEO } from '@/components/SEO';
import { AdminDashboardSkeleton } from '@/components/skeletons/AppSkeletons';
import { useAuth } from '@/context/AuthContext';
import { canManageStore } from '@/lib/storeAccess';
import { notificationService } from '@/services/notificationService';
import { productService, Product } from '@/services/productService';
import {
  AbandonedCartListItem,
  AbandonedCartSettings,
  ProductBundle,
  ProductUpsell,
  conversionService,
} from '@/services/conversionService';
import { adminDashboardHref } from '@/lib/adminDashboard';
import { getApiErrorMessage } from '@/lib/apiError';
import { analyticsService, type ConversionMetrics } from '@/services/analyticsService';
import { useCurrency } from '@/context/CurrencyContext';
import { catalogUsdToStoreInput, storeInputToCatalogUsd } from '@/lib/currency';

type Tab = 'abandoned' | 'upsells' | 'bundles';

export default function AdminConversionPage() {
  const { format, region, code } = useCurrency();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('abandoned');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [metrics, setMetrics] = useState<ConversionMetrics | null>(null);
  const [settings, setSettings] = useState<AbandonedCartSettings | null>(null);
  const [abandoned, setAbandoned] = useState<AbandonedCartListItem[]>([]);
  const [upsells, setUpsells] = useState<ProductUpsell[]>([]);
  const [bundles, setBundles] = useState<ProductBundle[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [upsellForm, setUpsellForm] = useState({
    sourceProductId: '',
    targetProductId: '',
    headline: 'Pairs well with',
    sortOrder: 0,
    isActive: true,
  });
  const [bundleForm, setBundleForm] = useState({
    name: '',
    description: '',
    discountPercent: 10,
    isActive: true,
    productIds: '' as string,
  });

  const load = async () => {
    const [s, a, u, b, p, m] = await Promise.all([
      conversionService.getAbandonedSettings().catch(() => null),
      conversionService.listAbandoned().catch(() => [] as AbandonedCartListItem[]),
      conversionService.listUpsellsAdmin().catch(() => [] as ProductUpsell[]),
      conversionService.listBundlesAdmin().catch(() => [] as ProductBundle[]),
      productService.getAll({ pageSize: 200, includeHiddenCategories: true }).then((r) => ('products' in r ? r.products : (r as Product[]))).catch(() => [] as Product[]),
      analyticsService.getConversionMetrics().catch(() => null),
    ]);
    if (s) setSettings(s);
    setAbandoned(a);
    setUpsells(u);
    setBundles(b);
    setProducts(Array.isArray(p) ? p : []);
    setMetrics(m);
  };

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !canManageStore(user)) {
      router.replace(isAuthenticated ? '/' : '/login?redirect=' + encodeURIComponent(router.asPath));
      return;
    }
    load()
      .catch((err) => notificationService.error(getApiErrorMessage(err, 'Failed to load conversion data')))
      .finally(() => setLoading(false));
  }, [authLoading, isAuthenticated, user, router]);

  const tabBtn = (id: Tab, label: string) => (
    <button
      type="button"
      onClick={() => setTab(id)}
      className={`touch-manipulation rounded-xl px-4 py-2 text-sm font-semibold ${
        tab === id ? 'bg-button text-button-text' : 'border border-foreground/20 text-foreground/80'
      }`}
    >
      {label}
    </button>
  );

  const field =
    'mt-1 w-full rounded-xl border border-foreground/20 bg-contrast px-3 py-2 text-foreground placeholder:text-foreground/40';

  if (authLoading) {
    return (
      <AdminShell>
        <div className="flex justify-center py-24">
          <AdminDashboardSkeleton />
        </div>
      </AdminShell>
    );
  }

  if (!isAuthenticated || !canManageStore(user)) {
    return null;
  }

  if (loading) {
    return (
      <AdminShell>
        <div className="flex justify-center py-24">
          <AdminDashboardSkeleton />
        </div>
      </AdminShell>
    );
  }

  return (
    <AdminShell>
      <SEO title="Conversion" noindex />
      <div className="page-shell py-8 max-w-5xl mx-auto px-4 overflow-x-hidden">
        <Link href={adminDashboardHref()} className="text-button hover:text-button-200 text-sm font-medium">
          ← Back to dashboard
        </Link>
        <h1 className="text-3xl font-bold text-foreground mt-4 mb-2">Conversion tools</h1>
        <p className="text-foreground/70 mb-6">
          Abandoned cart recovery, product upsells, and bundles. Growth/Pro plans required for these features.
        </p>
        {metrics ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-6 min-w-0">
            <div className="rounded-xl border border-foreground/10 bg-contrast p-3">
              <p className="text-xs text-foreground/50">Carts captured</p>
              <p className="text-xl font-bold tabular-nums">{metrics.abandonedCaptured}</p>
            </div>
            <div className="rounded-xl border border-foreground/10 bg-contrast p-3">
              <p className="text-xs text-foreground/50">Recovered</p>
              <p className="text-xl font-bold tabular-nums">
                {metrics.abandonedRecovered}{' '}
                <span className="text-sm font-normal text-foreground/60">
                  ({metrics.abandonedRecoveryRate}%)
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-foreground/10 bg-contrast p-3">
              <p className="text-xs text-foreground/50">Coupon revenue</p>
              <p className="text-xl font-bold tabular-nums">
                {format(metrics.couponAttributedRevenue)}
                <span className="text-sm font-normal text-foreground/60">
                  {' '}
                  / {metrics.couponOrders} orders
                </span>
              </p>
            </div>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2 mb-8">
          {tabBtn('abandoned', 'Abandoned cart')}
          {tabBtn('upsells', 'Upsells')}
          {tabBtn('bundles', 'Bundles')}
        </div>

        {tab === 'abandoned' && settings ? (
          <div className="space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                try {
                  const saved = await conversionService.saveAbandonedSettings({
                    isEnabled: settings.isEnabled,
                    delayMinutes: settings.delayMinutes,
                    step2DelayMinutes: settings.step2DelayMinutes ?? 1440,
                    step3DelayMinutes: settings.step3DelayMinutes ?? 2880,
                    incentiveMinCartTotal: settings.incentiveMinCartTotal ?? 75,
                    emailSubject: settings.emailSubject,
                    emailIntro: settings.emailIntro,
                    discountCouponCode: settings.discountCouponCode,
                  });
                  setSettings(saved);
                  notificationService.success('Abandoned cart settings saved');
                } catch (err) {
                  notificationService.error(getApiErrorMessage(err, 'Save failed — check plan entitlements'));
                } finally {
                  setBusy(false);
                }
              }}
              className="rounded-2xl border border-foreground/10 bg-contrast p-5 space-y-3 shadow-sm"
            >
              <label className="flex items-center gap-2 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={settings.isEnabled}
                  onChange={(e) => setSettings({ ...settings, isEnabled: e.target.checked })}
                />
                Enable abandoned cart emails
              </label>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block text-sm text-foreground/80">
                  Email 1 delay (min)
                  <input
                    type="number"
                    min={5}
                    className={field}
                    value={settings.delayMinutes}
                    onChange={(e) => setSettings({ ...settings, delayMinutes: Number(e.target.value) })}
                  />
                  <span className="mt-1 block text-[11px] text-foreground/50">Default 60 ≈ 1h</span>
                </label>
                <label className="block text-sm text-foreground/80">
                  Email 2 delay (min)
                  <input
                    type="number"
                    min={30}
                    className={field}
                    value={settings.step2DelayMinutes ?? 1440}
                    onChange={(e) =>
                      setSettings({ ...settings, step2DelayMinutes: Number(e.target.value) })
                    }
                  />
                  <span className="mt-1 block text-[11px] text-foreground/50">Default 1440 ≈ 24h</span>
                </label>
                <label className="block text-sm text-foreground/80">
                  Email 3 delay (min)
                  <input
                    type="number"
                    min={60}
                    className={field}
                    value={settings.step3DelayMinutes ?? 2880}
                    onChange={(e) =>
                      setSettings({ ...settings, step3DelayMinutes: Number(e.target.value) })
                    }
                  />
                  <span className="mt-1 block text-[11px] text-foreground/50">Default 2880 ≈ 48h</span>
                </label>
              </div>
              <label className="block text-sm text-foreground/80">
                Email subject (step 1)
                <input
                  className={field}
                  value={settings.emailSubject}
                  onChange={(e) => setSettings({ ...settings, emailSubject: e.target.value })}
                />
              </label>
              <label className="block text-sm text-foreground/80">
                Email intro (step 1)
                <textarea
                  className={field}
                  rows={3}
                  value={settings.emailIntro}
                  onChange={(e) => setSettings({ ...settings, emailIntro: e.target.value })}
                />
              </label>
              <label className="block text-sm text-foreground/80">
                Recovery coupon (step 3 only, high-value carts)
                <input
                  className={field}
                  value={settings.discountCouponCode || ''}
                  onChange={(e) => setSettings({ ...settings, discountCouponCode: e.target.value })}
                />
              </label>
              <label className="block text-sm text-foreground/80">
                Min cart total for step-3 incentive ({code})
                <input
                  type="number"
                  min={0}
                  step={1}
                  className={field}
                  value={catalogUsdToStoreInput(settings.incentiveMinCartTotal ?? 75, region)}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      incentiveMinCartTotal: storeInputToCatalogUsd(e.target.value, region) ?? 0,
                    })
                  }
                />
                <span className="mt-1 block text-[11px] text-foreground/50">
                  Coupon is only emailed on the final reminder when cart ≥ this amount.
                </span>
              </label>
              <button
                type="submit"
                disabled={busy}
                className="touch-manipulation rounded-xl bg-button text-button-text px-4 py-2.5 text-sm font-semibold disabled:opacity-40"
              >
                Save settings
              </button>
            </form>

            <div>
              <h2 className="text-lg font-semibold text-foreground mb-3">Recent abandoned carts</h2>
              {abandoned.length === 0 ? (
                <p className="text-sm text-foreground/60">No abandoned carts captured yet.</p>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-foreground/10 bg-contrast shadow-sm">
                  <table className="min-w-full text-sm text-left">
                    <thead className="bg-foreground/5 text-foreground/60">
                      <tr>
                        <th className="px-3 py-2">Email</th>
                        <th className="px-3 py-2">Total</th>
                        <th className="px-3 py-2">Items</th>
                        <th className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {abandoned.map((row) => (
                        <tr key={row.id} className="border-t border-foreground/10">
                          <td className="px-3 py-2 text-foreground break-all">{row.email}</td>
                          <td className="px-3 py-2 tabular-nums text-foreground/80">
                            {format(row.cartTotal)}
                          </td>
                          <td className="px-3 py-2 text-foreground/70">{row.itemCount}</td>
                          <td className="px-3 py-2 text-foreground/70">{row.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : null}

        {tab === 'upsells' ? (
          <div className="space-y-6">
            <form
              onSubmit={async (e: FormEvent) => {
                e.preventDefault();
                setBusy(true);
                try {
                  await conversionService.upsertUpsell(upsellForm);
                  notificationService.success('Upsell saved');
                  await load();
                } catch (err) {
                  notificationService.error(getApiErrorMessage(err, 'Upsell save failed'));
                } finally {
                  setBusy(false);
                }
              }}
              className="rounded-2xl border border-foreground/10 bg-contrast p-5 space-y-3 shadow-sm"
            >
              <h2 className="text-lg font-semibold text-foreground">Add upsell</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="text-sm text-foreground/80">
                  Source product
                  <select
                    required
                    className={field}
                    value={upsellForm.sourceProductId}
                    onChange={(e) => setUpsellForm((f) => ({ ...f, sourceProductId: e.target.value }))}
                  >
                    <option value="">Select…</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm text-foreground/80">
                  Suggest product
                  <select
                    required
                    className={field}
                    value={upsellForm.targetProductId}
                    onChange={(e) => setUpsellForm((f) => ({ ...f, targetProductId: e.target.value }))}
                  >
                    <option value="">Select…</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm text-foreground/80 sm:col-span-2">
                  Headline
                  <input
                    className={field}
                    value={upsellForm.headline}
                    onChange={(e) => setUpsellForm((f) => ({ ...f, headline: e.target.value }))}
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="touch-manipulation rounded-xl bg-button text-button-text px-4 py-2 text-sm font-semibold disabled:opacity-40"
              >
                Save upsell
              </button>
            </form>
            <ul className="space-y-2">
              {upsells.map((u) => (
                <li
                  key={u.id}
                  className="rounded-2xl border border-foreground/10 bg-contrast p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm"
                >
                  <div className="min-w-0">
                    <p className="text-foreground text-sm">
                      {products.find((p) => p.id === u.sourceProductId)?.name || u.sourceProductId}
                      {' → '}
                      <span className="font-semibold">{u.targetName}</span>
                    </p>
                    <p className="text-xs text-foreground/60">{u.headline || '—'}</p>
                  </div>
                  <button
                    type="button"
                    className="touch-manipulation text-sm text-red-600 hover:text-red-700"
                    onClick={async () => {
                      try {
                        await conversionService.deleteUpsell(u.id);
                        await load();
                      } catch (err) {
                        notificationService.error(getApiErrorMessage(err, 'Delete failed'));
                      }
                    }}
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {tab === 'bundles' ? (
          <div className="space-y-6">
            <form
              onSubmit={async (e: FormEvent) => {
                e.preventDefault();
                const ids = bundleForm.productIds
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean);
                if (ids.length < 2) {
                  notificationService.error('Pick at least two product IDs (comma-separated)');
                  return;
                }
                setBusy(true);
                try {
                  await conversionService.upsertBundle({
                    name: bundleForm.name,
                    description: bundleForm.description,
                    discountPercent: bundleForm.discountPercent,
                    isActive: bundleForm.isActive,
                    items: ids.map((productId) => ({ productId, quantity: 1 })),
                  });
                  notificationService.success('Bundle saved');
                  setBundleForm({ name: '', description: '', discountPercent: 10, isActive: true, productIds: '' });
                  await load();
                } catch (err) {
                  notificationService.error(getApiErrorMessage(err, 'Bundle save failed'));
                } finally {
                  setBusy(false);
                }
              }}
              className="rounded-2xl border border-foreground/10 bg-contrast p-5 space-y-3 shadow-sm"
            >
              <h2 className="text-lg font-semibold text-foreground">Create bundle</h2>
              <label className="block text-sm text-foreground/80">
                Name
                <input
                  required
                  className={field}
                  value={bundleForm.name}
                  onChange={(e) => setBundleForm((f) => ({ ...f, name: e.target.value }))}
                />
              </label>
              <label className="block text-sm text-foreground/80">
                Discount %
                <input
                  type="number"
                  min={0}
                  max={90}
                  className={field}
                  value={bundleForm.discountPercent}
                  onChange={(e) => setBundleForm((f) => ({ ...f, discountPercent: Number(e.target.value) }))}
                />
              </label>
              <label className="block text-sm text-foreground/80">
                Product IDs (comma-separated, min 2)
                <input
                  required
                  className={field}
                  value={bundleForm.productIds}
                  onChange={(e) => setBundleForm((f) => ({ ...f, productIds: e.target.value }))}
                  placeholder={products.slice(0, 2).map((p) => p.id).join(',')}
                />
              </label>
              <p className="text-xs text-foreground/50">
                Products: {products.slice(0, 8).map((p) => `${p.name}=${p.id.slice(0, 8)}…`).join(' · ')}
              </p>
              <button
                type="submit"
                disabled={busy}
                className="touch-manipulation rounded-xl bg-button text-button-text px-4 py-2 text-sm font-semibold disabled:opacity-40"
              >
                Save bundle
              </button>
            </form>
            <ul className="space-y-3">
              {bundles.map((b) => (
                <li key={b.id} className="rounded-2xl border border-foreground/10 bg-contrast p-4 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:justify-between gap-2">
                    <div>
                      <p className="font-semibold text-foreground">{b.name}</p>
                      <p className="text-sm text-foreground/70">
                        {b.discountPercent}% off · list {format(b.listTotal)} → bundle {format(b.bundleTotal)}
                      </p>
                      <p className="text-xs text-foreground/50 mt-1">
                        {b.items.map((i) => i.name).join(' + ')}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="touch-manipulation text-sm text-red-600 hover:text-red-700 shrink-0"
                      onClick={async () => {
                        try {
                          await conversionService.deleteBundle(b.id);
                          await load();
                        } catch (err) {
                          notificationService.error(getApiErrorMessage(err, 'Delete failed'));
                        }
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </AdminShell>
  );
}
