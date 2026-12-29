import { FormEvent, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Layout } from '@/components/Layout';
import { SEO } from '@/components/SEO';
import { IMAGE_SIZES } from '@/lib/imageSizes';
import { guestService, type GuestOrderDetail } from '@/services/guestService';
import { type OrderReturn } from '@/services/returnService';
import { notificationService } from '@/services/notificationService';
import { getApiErrorMessage } from '@/lib/apiError';
import { useCurrency } from '@/context/CurrencyContext';
import { useStoreBrand, brandPageTitle } from '@/context/StoreBrandContext';
import {
  storefrontFieldStackClassName,
  storefrontInputClassName,
  storefrontLabelClassName,
  storefrontPrimaryButtonClassName,
  storefrontTextareaClassName,
} from '@/lib/storefrontFormStyles';

export default function TrackOrderPage() {
  const { format } = useCurrency();
  const { storeName } = useStoreBrand();
  const [orderCode, setOrderCode] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [order, setOrder] = useState<GuestOrderDetail | null>(null);
  const [returns, setReturns] = useState<OrderReturn[]>([]);
  const [returnReason, setReturnReason] = useState('');
  const [returnNotes, setReturnNotes] = useState('');
  const [returnQty, setReturnQty] = useState<Record<string, number>>({});
  const [returnBusy, setReturnBusy] = useState(false);

  const returnedQty = (orderItemId: string) =>
    returns
      .filter((r) => !['Rejected', 'Cancelled'].includes(r.status))
      .reduce(
        (sum, r) => sum + (r.items ?? []).filter((i) => i.orderItemId === orderItemId).reduce((s, i) => s + i.quantity, 0),
        0
      );

  const canRequestReturn = useMemo(() => {
    const status = order?.status || '';
    if (status !== 'Delivered' && status !== 'Shipped') return false;
    return (order?.orderItems ?? []).some((item) => item.quantity - returnedQty(item.id) > 0);
  }, [order, returns]);

  const loadReturns = async (code: string, mail: string) => {
    try {
      const list = await guestService.listReturns(code, mail);
      setReturns(Array.isArray(list) ? list : []);
    } catch {
      setReturns([]);
    }
  };

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const detail = await guestService.lookupOrder(orderCode.trim(), email.trim());
      setOrder(detail);
      await loadReturns(detail.orderCode, email.trim());
    } catch (err) {
      setOrder(null);
      setReturns([]);
      notificationService.error(getApiErrorMessage(err, 'No order matches that number and email.'));
    } finally {
      setBusy(false);
    }
  };

  const handleRequestReturn = async (e: FormEvent) => {
    e.preventDefault();
    if (!order || !returnReason.trim()) return;
    const items = (order.orderItems ?? [])
      .map((item) => ({ orderItemId: item.id, quantity: returnQty[item.id] ?? 0 }))
      .filter((item) => item.quantity > 0);
    if (items.length === 0) {
      notificationService.error('Choose at least one item to return');
      return;
    }
    setReturnBusy(true);
    try {
      const created = await guestService.requestReturn(
        order.orderCode,
        email.trim(),
        returnReason.trim(),
        returnNotes.trim() || undefined,
        items
      );
      setReturns((prev) => [created, ...prev]);
      setReturnReason('');
      setReturnNotes('');
      setReturnQty({});
      notificationService.success('Return requested');
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Could not request return'));
    } finally {
      setReturnBusy(false);
    }
  };

  const handleCancelReturn = async (returnId: string) => {
    setReturnBusy(true);
    try {
      const updated = await guestService.cancelReturn(returnId, email.trim());
      setReturns((prev) => prev.map((r) => (r.id === returnId ? updated : r)));
      notificationService.success('Return cancelled');
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Could not cancel return'));
    } finally {
      setReturnBusy(false);
    }
  };

  return (
    <Layout>
      <SEO
        title={brandPageTitle('Track order', storeName)}
        description={`Track an ${storeName || 'Annviya'} rice order with the order number and checkout email. Guest shoppers can request a return after the order ships.`}
      />
      <div className="min-h-screen bg-primary py-10 px-4 sm:px-6">
        <div className="mx-auto max-w-2xl space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Track an order</h1>
            <p className="mt-2 text-sm text-foreground/70">
              Enter the order number and the email used at checkout. Guest shoppers can request a return here after the
              order ships.
            </p>
          </div>

          <form onSubmit={handleLookup} className={`${storefrontFieldStackClassName} rounded-2xl border border-slate-200 bg-white p-4 sm:p-6`}>
            <label className={storefrontLabelClassName}>
              Order number
              <input
                required
                value={orderCode}
                onChange={(e) => setOrderCode(e.target.value)}
                className={`${storefrontInputClassName} mt-1.5`}
                placeholder="ORD-…"
                autoComplete="off"
              />
            </label>
            <label className={storefrontLabelClassName}>
              Email
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`${storefrontInputClassName} mt-1.5`}
                autoComplete="email"
              />
            </label>
            <button type="submit" disabled={busy} className={storefrontPrimaryButtonClassName}>
              {busy ? 'Looking up…' : 'Find order'}
            </button>
          </form>

          {order ? (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-xl font-bold text-foreground break-words">Order {order.orderCode}</h2>
                  <p className="text-sm text-foreground/70">Status: {order.status}</p>
                </div>
                <p className="shrink-0 font-semibold tabular-nums text-foreground">{format(order.totalAmount)}</p>
              </div>

              {(order.trackingNumber || order.trackingUrl) && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
                  {order.trackingNumber ? <p>Tracking: {order.trackingNumber}</p> : null}
                  {order.trackingUrl ? (
                    <a href={order.trackingUrl} className="text-button font-semibold underline" target="_blank" rel="noreferrer">
                      Open tracking
                    </a>
                  ) : null}
                </div>
              )}

              <ul className="space-y-3">
                {(order.orderItems ?? []).map((line) => (
                  <li key={line.id} className="flex gap-3 min-w-0 overflow-hidden">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                      {line.product?.imageUrl ? (
                        <Image
                          src={line.product.imageUrl}
                          alt={line.product.name || 'Product'}
                          fill
                          sizes={IMAGE_SIZES.orderThumb}
                          className="object-contain p-0.5"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-foreground break-words">{line.product?.name || 'Product'}</p>
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <p className="text-sm text-foreground/70">
                          Qty {line.quantity} × {format(line.price)}
                        </p>
                        <p className="shrink-0 tabular-nums text-sm font-semibold">{format(line.price * line.quantity)}</p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {(canRequestReturn || returns.length > 0) && (
                <div className="border-t border-slate-200 pt-4 space-y-4">
                  <h3 className="text-lg font-bold text-foreground">Returns</h3>
                  {returns.length > 0 ? (
                    <ul className="space-y-2">
                      {returns.map((r) => (
                        <li key={r.id} className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
                          <p className="font-semibold text-foreground">
                            {r.returnCode || 'Return'} · {r.status}
                          </p>
                          <p className="mt-1 text-foreground/70">{r.reason}</p>
                          {r.status === 'Requested' ? (
                            <button
                              type="button"
                              disabled={returnBusy}
                              onClick={() => void handleCancelReturn(r.id)}
                              className="mt-2 min-h-[44px] text-xs font-semibold text-button hover:underline touch-manipulation"
                            >
                              Cancel request
                            </button>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {canRequestReturn ? (
                    <form onSubmit={handleRequestReturn} className="space-y-3 rounded-xl border border-slate-200 p-4">
                      <p className="text-sm text-foreground/70">
                        Choose the items to send back. The store reviews the request, then refunds after the items arrive.
                      </p>
                      <ul className="space-y-2">
                        {(order.orderItems ?? []).map((item) => {
                          const remaining = item.quantity - returnedQty(item.id);
                          if (remaining <= 0) return null;
                          return (
                            <li
                              key={item.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2"
                            >
                              <span className="min-w-0 text-sm text-foreground break-words">
                                {item.product?.name || 'Product'}
                              </span>
                              <label className="text-xs text-foreground/60">
                                Qty
                                <input
                                  type="number"
                                  min={0}
                                  max={remaining}
                                  value={returnQty[item.id] ?? 0}
                                  onChange={(e) =>
                                    setReturnQty((prev) => ({
                                      ...prev,
                                      [item.id]: Math.max(0, Math.min(remaining, parseInt(e.target.value || '0', 10))),
                                    }))
                                  }
                                  className="ml-2 min-h-[44px] w-16 rounded-lg border border-slate-200 px-2 py-1.5 text-sm touch-manipulation"
                                />
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                      <label className={storefrontLabelClassName}>
                        Reason
                        <input
                          required
                          minLength={3}
                          value={returnReason}
                          onChange={(e) => setReturnReason(e.target.value)}
                          className={`${storefrontInputClassName} mt-1.5`}
                          placeholder="Wrong size, damaged, etc."
                        />
                      </label>
                      <label className={storefrontLabelClassName}>
                        Notes (optional)
                        <textarea
                          value={returnNotes}
                          onChange={(e) => setReturnNotes(e.target.value)}
                          rows={2}
                          className={`${storefrontTextareaClassName} mt-1.5`}
                        />
                      </label>
                      <button type="submit" disabled={returnBusy} className={storefrontPrimaryButtonClassName}>
                        {returnBusy ? 'Submitting…' : 'Request return'}
                      </button>
                    </form>
                  ) : null}
                </div>
              )}
            </div>
          ) : null}

          <p className="text-sm text-foreground/60">
            Have an account?{' '}
            <Link href="/orders" className="font-semibold text-button">
              View your orders
            </Link>
          </p>
        </div>
      </div>
    </Layout>
  );
}
