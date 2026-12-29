import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import Script from 'next/script';
import { AdminShell } from '@/components/admin/AdminShell';
import { SEO } from '@/components/SEO';
import { AdminFormSkeleton } from '@/components/skeletons/AppSkeletons';
import { useAuth } from '@/context/AuthContext';
import { canManageStore, isStoreOwner } from '@/lib/storeAccess';
import { notificationService } from '@/services/notificationService';
import {
  BillingSummary,
  billingService,
} from '@/services/billingService';
import { adminDashboardHref } from '@/lib/adminDashboard';
import { getApiErrorMessage } from '@/lib/apiError';
import {
  formatEntitlementValue,
  entitlementLabel,
  isEntitlementOverLimit,
  sortEntitlements,
} from '@/lib/entitlements';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export default function StoreBillingPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [summary, setSummary] = useState<BillingSummary | null>(null);
  const [planInterval, setPlanInterval] = useState<'monthly' | 'yearly'>('monthly');

  const load = async () => {
    const data = await billingService.getCurrent();
    setSummary(data);
  };

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !isStoreOwner(user)) {
      router.replace(
        !isAuthenticated
          ? '/login?redirect=' + encodeURIComponent(router.asPath)
          : canManageStore(user)
            ? '/admin'
            : '/'
      );
      return;
    }
    load()
      .catch((err) => notificationService.error(getApiErrorMessage(err, 'Failed to load billing')))
      .finally(() => setLoading(false));
  }, [authLoading, isAuthenticated, user, router]);

  useEffect(() => {
    if (router.query.paid === '1') {
      notificationService.success('Payment received — refreshing plan');
      load().catch(() => undefined);
    }
  }, [router.query.paid]);

  const startCheckout = async (kind: string, referenceId: string, billingInterval = 'monthly') => {
    setBusy(`${kind}:${referenceId}`);
    try {
      const checkout = await billingService.checkout({ kind, referenceId, billingInterval });
      if (checkout.provider === 'none' || checkout.amount <= 0) {
        notificationService.success('Plan updated');
        await load();
        return;
      }

      if (checkout.provider === 'razorpay' && checkout.providerOrderId) {
        await openRazorpay(checkout.invoiceId, checkout.providerOrderId, checkout.amount, checkout.currency, checkout.publishableKey);
        return;
      }

      if (checkout.checkoutUrl) {
        window.location.href = checkout.checkoutUrl;
        return;
      }

      notificationService.success('Checkout started');
      await load();
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Checkout failed'));
    } finally {
      setBusy(null);
    }
  };

  const payExistingInvoice = async (invoiceId: string) => {
    setBusy(`pay:${invoiceId}`);
    try {
      const checkout = await billingService.payInvoice(invoiceId, '/admin/billing');
      if (checkout.provider === 'none' || checkout.amount <= 0) {
        notificationService.success('Invoice settled');
        await load();
        return;
      }
      if (checkout.provider === 'razorpay' && checkout.providerOrderId) {
        await openRazorpay(
          checkout.invoiceId,
          checkout.providerOrderId,
          checkout.amount,
          checkout.currency,
          checkout.publishableKey
        );
        return;
      }
      if (checkout.checkoutUrl) {
        window.location.href = checkout.checkoutUrl;
        return;
      }
      await load();
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Payment failed'));
    } finally {
      setBusy(null);
    }
  };

  const openRazorpay = async (
    invoiceId: string,
    orderId: string,
    amount: number,
    currency: string,
    key?: string
  ) => {
    const keyId = key || summary?.publishableKey;
    if (!keyId || !window.Razorpay) {
      notificationService.error('Razorpay is not ready. Check gateway keys and reload.');
      return;
    }

    const rzp = new window.Razorpay({
      key: keyId,
      amount: Math.round(amount * 100),
      currency: currency || 'INR',
      name: 'Tillwise',
      description: 'Subscription',
      order_id: orderId,
      handler: async (response: {
        razorpay_payment_id: string;
        razorpay_order_id?: string;
        razorpay_signature?: string;
      }) => {
        try {
          await billingService.confirmRazorpay({
            invoiceId,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpayOrderId: response.razorpay_order_id,
            razorpaySignature: response.razorpay_signature,
          });
          notificationService.success('Payment confirmed');
          await load();
        } catch (err) {
          notificationService.error(getApiErrorMessage(err, 'Could not confirm payment'));
        }
      },
    });
    rzp.open();
  };

  if (authLoading) {
    return (
      <AdminShell>
        <div className="flex justify-center py-24">
          <AdminFormSkeleton />
        </div>
      </AdminShell>
    );
  }

  if (!isAuthenticated || !isStoreOwner(user)) {
    return null;
  }

  if (loading || !summary) {
    return (
      <AdminShell>
        <div className="flex justify-center py-24">
          <AdminFormSkeleton />
        </div>
      </AdminShell>
    );
  }

  const sub = summary.subscription;

  return (
    <AdminShell>
      <SEO title="Billing" noindex />
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <div className="w-full mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 overflow-x-hidden">
        <header className="mb-6">
          <Link
            href={adminDashboardHref()}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground/50 hover:text-foreground touch-manipulation"
          >
            ← Dashboard
          </Link>
          <h1 className="mt-2 font-display text-2xl sm:text-[1.75rem] font-bold tracking-tight text-foreground">
            Billing & plan
          </h1>
          <p className="mt-1 text-sm text-foreground/60 leading-relaxed max-w-2xl">
            Plan, entitlements, upgrades, and invoices
            {summary.activeProviderId ? ` · gateway ${summary.activeProviderId}` : ''}.
          </p>
        </header>

        <section className="rounded-lg border border-foreground/10 bg-contrast p-4 sm:p-5 mb-6 space-y-3">
          <h2 className="text-sm font-semibold text-foreground tracking-tight">Current plan</h2>
          <p className="text-foreground text-xl font-bold">
            {sub.planName}{' '}
            <span className="text-sm font-normal text-foreground/60">
              ({sub.status}
              {sub.billingInterval ? ` · ${sub.billingInterval}` : ''})
            </span>
          </p>
          {sub.currentPeriodEnd ? (
            <p className="text-sm text-foreground/70">
              Period ends {new Date(sub.currentPeriodEnd).toLocaleDateString()}
            </p>
          ) : null}
          {(summary.feeAccruedPending ?? 0) > 0 ? (
            <p className="text-sm text-foreground/70">
              Platform fees accrued (pending invoice): {summary.payableInvoice?.currency || summary.availablePlans[0]?.currency || 'INR'}{' '}
              {summary.feeAccruedPending?.toFixed(2)}
            </p>
          ) : null}
          {sub.entitlements.some((e) => isEntitlementOverLimit(e)) ? (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              This catalog is over the current plan limit. Upgrade the plan or remove products before adding more.
            </p>
          ) : null}
          <ul className="text-sm text-foreground/80 space-y-1.5">
            {sortEntitlements(sub.entitlements).map((e) => (
              <li
                key={e.featureKey}
                className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 min-w-0"
              >
                <span className="min-w-0 break-words text-foreground/85">
                  {entitlementLabel(e)}
                </span>
                <span
                  className={`shrink-0 tabular-nums text-xs font-medium ${
                    isEntitlementOverLimit(e)
                      ? 'text-red-700'
                      : e.isEnabled
                        ? 'text-foreground/70'
                        : 'text-foreground/45'
                  }`}
                >
                  {formatEntitlementValue(e)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {summary.payableInvoice ? (
          <section className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 mb-8 space-y-3">
            <h2 className="text-lg font-semibold text-foreground">Payment due</h2>
            <p className="text-sm text-foreground/80">
              {summary.payableInvoice.invoiceType}
              {summary.payableInvoice.referenceId
                ? ` (${summary.payableInvoice.referenceId})`
                : ''}{' '}
              — {summary.payableInvoice.currency} {summary.payableInvoice.amount}
            </p>
            <button
              type="button"
              disabled={busy !== null}
              className="touch-manipulation rounded-xl bg-button text-button-text px-4 py-2 text-sm font-semibold disabled:opacity-40"
              onClick={() => payExistingInvoice(summary.payableInvoice!.id)}
            >
              Pay now
            </button>
          </section>
        ) : null}

        <section className="mb-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <h2 className="text-lg font-semibold text-foreground">Plans</h2>
            <div className="flex gap-2 text-sm">
              <button
                type="button"
                className={`touch-manipulation rounded-lg px-3 py-1.5 ${
                  planInterval === 'monthly' ? 'bg-button text-button-text' : 'border border-foreground/20'
                }`}
                onClick={() => setPlanInterval('monthly')}
              >
                Monthly
              </button>
              <button
                type="button"
                className={`touch-manipulation rounded-lg px-3 py-1.5 ${
                  planInterval === 'yearly' ? 'bg-button text-button-text' : 'border border-foreground/20'
                }`}
                onClick={() => setPlanInterval('yearly')}
              >
                Yearly
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {summary.availablePlans.map((p) => (
              <div key={p.id} className="rounded-2xl border border-foreground/10 bg-contrast p-4 min-w-0">
                <p className="font-semibold text-foreground">{p.name}</p>
                <p className="text-sm text-foreground/70 mt-1 break-words">{p.description}</p>
                <p className="mt-3 text-foreground tabular-nums">
                  {p.currency}{' '}
                  {planInterval === 'yearly' ? p.yearlyPrice : p.monthlyPrice}
                  <span className="text-xs text-foreground/50">
                    {planInterval === 'yearly' ? ' /yr' : ' /mo'}
                  </span>
                </p>
                <button
                  type="button"
                  disabled={busy !== null || (sub.planId === p.id && sub.status === 'Active')}
                  className="mt-3 touch-manipulation w-full rounded-xl bg-button text-button-text px-3 py-2 text-sm font-semibold disabled:opacity-40"
                  onClick={() => startCheckout('Plan', p.id, planInterval)}
                >
                  {sub.planId === p.id && sub.status === 'Active' ? 'Current' : 'Select'}
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-8">
          <h2 className="text-lg font-semibold text-foreground mb-3">Add-ons</h2>
          <ul className="space-y-2">
            {summary.availableAddOns.map((a) => (
              <li
                key={a.id}
                className="rounded-2xl border border-foreground/10 bg-contrast p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-foreground">{a.name}</p>
                  <p className="text-sm text-foreground/70">
                    {a.currency} {a.monthlyPrice}/mo
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy !== null}
                  className="touch-manipulation shrink-0 rounded-xl border border-foreground/20 px-3 py-2 text-sm font-semibold disabled:opacity-40"
                  onClick={() => startCheckout('AddOn', a.id)}
                >
                  Add
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-lg font-semibold text-foreground mb-3">Concierge</h2>
          <ul className="space-y-2">
            {summary.conciergePackages.map((c) => (
              <li
                key={c.id}
                className="rounded-2xl border border-foreground/10 bg-contrast p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-foreground">{c.name}</p>
                  <p className="text-sm text-foreground/70 break-words">{c.description}</p>
                  <p className="text-sm text-foreground mt-1 tabular-nums">
                    {c.currency} {c.price}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy !== null}
                  className="touch-manipulation shrink-0 rounded-xl bg-button text-button-text px-3 py-2 text-sm font-semibold disabled:opacity-40"
                  onClick={() => startCheckout('Concierge', c.id)}
                >
                  Purchase
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-foreground mb-3">Invoices</h2>
          {summary.invoices.length === 0 ? (
            <p className="text-foreground/60 text-sm">No invoices yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-foreground/10 bg-contrast">
              <table className="min-w-full text-sm text-left">
                <thead className="bg-foreground/5 text-foreground/60">
                  <tr>
                    <th className="px-3 py-2">Type</th>
                    <th className="px-3 py-2">Amount</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Provider</th>
                    <th className="px-3 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {summary.invoices.map((inv) => (
                    <tr key={inv.id} className="border-t border-foreground/10">
                      <td className="px-3 py-2 text-foreground">
                        {inv.invoiceType} {inv.referenceId ? `(${inv.referenceId})` : ''}
                      </td>
                      <td className="px-3 py-2 tabular-nums text-foreground/80">
                        {inv.currency} {inv.amount}
                      </td>
                      <td className="px-3 py-2 text-foreground/80">{inv.status}</td>
                      <td className="px-3 py-2 text-foreground/60">{inv.paymentProvider || '—'}</td>
                      <td className="px-3 py-2 text-right">
                        {['Pending', 'Open', 'Unpaid'].includes(inv.status) ? (
                          <button
                            type="button"
                            disabled={busy !== null}
                            className="touch-manipulation text-button text-sm font-semibold disabled:opacity-40"
                            onClick={() => payExistingInvoice(inv.id)}
                          >
                            Pay
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
