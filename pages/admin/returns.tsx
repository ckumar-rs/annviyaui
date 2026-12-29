import { FormEvent, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { AdminShell } from '@/components/admin/AdminShell';
import { SEO } from '@/components/SEO';
import { AdminListSkeleton } from '@/components/skeletons/AppSkeletons';
import { EmptyState } from '@/components/EmptyState';
import { useAuth } from '@/context/AuthContext';
import { canManageStore } from '@/lib/storeAccess';
import { returnService, type OrderReturn, type OrderReturnItem } from '@/services/returnService';
import { notificationService } from '@/services/notificationService';
import { getApiErrorMessage } from '@/lib/apiError';
import { adminDashboardHref } from '@/lib/adminDashboard';
import { adminInputClassName, adminPrimaryButtonClassName, adminSecondaryButtonClassName } from '@/lib/adminFormStyles';
import { useCurrency } from '@/context/CurrencyContext';

const FILTERS = ['All', 'Requested', 'Approved', 'Received', 'Refunded', 'Rejected', 'Cancelled'] as const;

export default function AdminReturnsPage() {
  const { format } = useCurrency();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<OrderReturn[]>([]);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [adminNote, setAdminNote] = useState('');
  const [scan, setScan] = useState('');
  const [matchedItemId, setMatchedItemId] = useState<string | null>(null);
  const [receive, setReceive] = useState<Record<string, { qty: number; restock: boolean }>>({});

  const load = async () => {
    const list = await returnService.adminList(200);
    setRows(list);
    return list;
  };

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      router.replace('/login?redirect=' + encodeURIComponent('/admin/returns'));
      return;
    }
    if (!canManageStore(user)) {
      router.replace('/');
      return;
    }
    load()
      .catch((err) => notificationService.error(getApiErrorMessage(err, 'Failed to load returns')))
      .finally(() => setLoading(false));
  }, [authLoading, isAuthenticated, user, router]);

  const visible = useMemo(
    () => (filter === 'All' ? rows : rows.filter((r) => r.status === filter)),
    [rows, filter]
  );
  const selected = rows.find((r) => r.id === selectedId) ?? visible[0] ?? null;

  useEffect(() => {
    if (!selected) return;
    setAdminNote(selected.adminNote || '');
    const next: Record<string, { qty: number; restock: boolean }> = {};
    for (const item of selected.items ?? []) {
      next[item.id] = {
        qty: selected.status === 'Approved' ? item.receivedQuantity : item.receivedQuantity || item.quantity,
        restock: item.restock !== false,
      };
    }
    setReceive(next);
    setScan('');
    setMatchedItemId(null);
  }, [selected?.id, selected?.status]);

  const apply = (updated: OrderReturn) => {
    setRows((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    setSelectedId(updated.id);
  };

  const setStatus = async (status: string) => {
    if (!selected) return;
    setBusy(true);
    try {
      const items =
        status === 'Received'
          ? (selected.items ?? []).map((item) => ({
              id: item.id,
              receivedQuantity: receive[item.id]?.qty ?? item.quantity,
              restock: receive[item.id]?.restock ?? true,
            }))
          : undefined;
      const updated = await returnService.setStatus(selected.id, status, adminNote.trim() || undefined, items);
      apply(updated);
      notificationService.success(`Marked ${status}`);
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Update failed'));
    } finally {
      setBusy(false);
    }
  };

  const handleScan = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected || !scan.trim()) return;
    try {
      const match = await returnService.scan(selected.id, scan.trim());
      if (match.returnItemId) {
        const line = (selected.items ?? []).find((item) => item.id === match.returnItemId);
        const max = line?.quantity ?? 0;
        const current = receive[match.returnItemId]?.qty ?? 0;
        if (current >= max) {
          notificationService.error(`${match.productName} is already fully counted`);
        } else {
          setReceive((prev) => ({
            ...prev,
            [match.returnItemId!]: {
              qty: Math.min(max, (prev[match.returnItemId!]?.qty ?? 0) + 1),
              restock: prev[match.returnItemId!]?.restock ?? true,
            },
          }));
          setMatchedItemId(match.returnItemId);
          notificationService.success(`Counted ${match.productName}`);
        }
      }
      setScan('');
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'No match for that barcode or SKU'));
    }
  };

  const lineLabel = (item: OrderReturnItem) =>
    [item.selectedColor, item.selectedSize].filter(Boolean).join(' / ');

  return (
    <AdminShell>
      <SEO title="Returns" noindex />
      <div className="page-shell max-w-6xl space-y-6 py-8 overflow-x-hidden">
        <div>
          <Link href={adminDashboardHref()} className="text-sm font-medium text-button hover:underline">
            ← Dashboard
          </Link>
          <h1 className="mt-3 text-3xl font-bold text-foreground">Returns</h1>
          <p className="mt-1 text-foreground/65">
            Approve the request, scan items when they arrive, restock sellable units, then refund.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              className={`touch-manipulation rounded-full px-3 py-1.5 text-sm font-semibold ${
                filter === s ? 'bg-button text-button-text' : 'border border-foreground/15 text-foreground'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <AdminListSkeleton />
          </div>
        ) : rows.length === 0 ? (
          <EmptyState title="No returns yet" description="When shoppers request a return, it will show here." />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] gap-4 min-w-0">
            <ul className="space-y-2 min-w-0">
              {visible.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(r.id)}
                    className={`w-full text-left rounded-2xl border px-4 py-3 touch-manipulation ${
                      selected?.id === r.id ? 'border-button bg-button/5' : 'border-foreground/10 bg-contrast'
                    }`}
                  >
                    <p className="font-semibold text-foreground break-words">
                      {r.returnCode || r.orderCode || r.orderId.slice(0, 8)}
                    </p>
                    <p className="text-xs text-foreground/55 mt-0.5">
                      {r.status} · {r.orderCode || r.orderId.slice(0, 8)}
                    </p>
                  </button>
                </li>
              ))}
            </ul>

            {selected ? (
              <section className="rounded-2xl border border-foreground/10 bg-contrast p-4 sm:p-5 space-y-4 min-w-0">
                <div>
                  <p className="text-xs uppercase tracking-wide text-foreground/45">{selected.status}</p>
                  <h2 className="text-xl font-bold text-foreground break-words">
                    {selected.returnCode || 'Return'} · {selected.orderCode || selected.orderId.slice(0, 8)}
                  </h2>
                  <p className="mt-1 text-sm text-foreground/70 break-words">{selected.reason}</p>
                  {selected.notes ? <p className="mt-1 text-xs text-foreground/50 break-words">{selected.notes}</p> : null}
                  <p className="mt-2 text-xs text-foreground/45">{new Date(selected.createdAt).toLocaleString()}</p>
                </div>

                <ul className="divide-y divide-foreground/10">
                  {(selected.items ?? []).map((item) => (
                    <li
                      key={item.id}
                      className={`py-3 space-y-2 ${matchedItemId === item.id ? 'rounded-xl bg-button/5 px-2' : ''}`}
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="font-medium text-foreground break-words">
                          {item.productName}
                          {lineLabel(item) ? ` · ${lineLabel(item)}` : ''}
                        </p>
                        <p className="text-sm tabular-nums text-foreground/70">
                          {item.quantity} × {format(item.unitPrice)}
                        </p>
                      </div>
                      <p className="text-xs font-mono text-foreground/50 break-all">
                        {item.barcode ? `Barcode ${item.barcode}` : 'No barcode'}
                        {item.sku ? ` · SKU ${item.sku}` : ''}
                      </p>
                      {selected.status === 'Approved' ? (
                        <div className="flex flex-wrap items-center gap-3">
                          <label className="text-xs text-foreground/60">
                            Received
                            <input
                              type="number"
                              min={0}
                              max={item.quantity}
                              value={receive[item.id]?.qty ?? item.quantity}
                              onChange={(e) =>
                                setReceive((prev) => ({
                                  ...prev,
                                  [item.id]: {
                                    qty: Math.max(0, Math.min(item.quantity, parseInt(e.target.value || '0', 10))),
                                    restock: prev[item.id]?.restock ?? true,
                                  },
                                }))
                              }
                              className="ml-2 min-h-[44px] w-16 rounded-lg border border-foreground/20 px-2 py-1.5 text-sm touch-manipulation"
                            />
                          </label>
                          <label className="inline-flex items-center gap-1.5 text-xs text-foreground/70">
                            <input
                              type="checkbox"
                              checked={receive[item.id]?.restock ?? true}
                              onChange={(e) =>
                                setReceive((prev) => ({
                                  ...prev,
                                  [item.id]: { qty: prev[item.id]?.qty ?? item.quantity, restock: e.target.checked },
                                }))
                              }
                            />
                            Restock
                          </label>
                        </div>
                      ) : selected.status === 'Received' || selected.status === 'Refunded' ? (
                        <p className="text-xs text-foreground/55">
                          Received {item.receivedQuantity}
                          {item.restock ? ' · restocked' : ' · not restocked'}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>

                {selected.status === 'Approved' ? (
                  <form onSubmit={handleScan} className="flex flex-col sm:flex-row gap-2">
                    <input
                      value={scan}
                      onChange={(e) => setScan(e.target.value)}
                      className={adminInputClassName}
                      placeholder="Scan barcode or SKU"
                      autoComplete="off"
                    />
                    <button type="submit" className={adminSecondaryButtonClassName}>
                      Match scan
                    </button>
                  </form>
                ) : null}

                <label className="block text-sm font-medium text-foreground">
                  Admin note
                  <textarea
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    rows={2}
                    className={`${adminInputClassName} mt-1`}
                  />
                </label>

                {selected.refundAmount ? (
                  <p className="text-sm text-foreground/70">Refunded {format(selected.refundAmount)}</p>
                ) : null}

                <div className="flex flex-wrap gap-2">
                  {selected.status === 'Requested' ? (
                    <>
                      <button type="button" disabled={busy} onClick={() => void setStatus('Approved')} className={adminPrimaryButtonClassName}>
                        Approve
                      </button>
                      <button type="button" disabled={busy} onClick={() => void setStatus('Rejected')} className={adminSecondaryButtonClassName}>
                        Reject
                      </button>
                    </>
                  ) : null}
                  {selected.status === 'Approved' ? (
                    <>
                      <button type="button" disabled={busy} onClick={() => void setStatus('Received')} className={adminPrimaryButtonClassName}>
                        Mark received
                      </button>
                      <button type="button" disabled={busy} onClick={() => void setStatus('Cancelled')} className={adminSecondaryButtonClassName}>
                        Cancel
                      </button>
                    </>
                  ) : null}
                  {selected.status === 'Received' ? (
                    <button type="button" disabled={busy} onClick={() => void setStatus('Refunded')} className={adminPrimaryButtonClassName}>
                      Issue refund
                    </button>
                  ) : null}
                </div>
              </section>
            ) : null}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
