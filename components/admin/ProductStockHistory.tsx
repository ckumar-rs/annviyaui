import { useEffect, useState } from 'react';
import { productService, ProductStockEvent } from '@/services/productService';

const REASON_LABELS: Record<string, string> = {
  order: 'Order placed',
  order_cancelled: 'Order cancelled',
  return: 'Return restocked',
  admin_edit: 'Admin edit',
  bulk_edit: 'Bulk edit',
  system: 'System',
};

export function ProductStockHistory({ productId, refreshKey }: { productId: string; refreshKey?: number }) {
  const [events, setEvents] = useState<ProductStockEvent[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    productService
      .getStockHistory(productId)
      .then((rows) => !cancelled && setEvents(rows))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [productId, refreshKey]);

  return (
    <section className="rounded-2xl border border-foreground/10 bg-contrast p-4 sm:p-5">
      <h3 className="text-base font-bold text-foreground">Stock history</h3>
      <p className="text-xs text-foreground/50 mt-0.5">Every stock change, newest first.</p>
      {failed ? (
        <p className="mt-3 text-sm text-foreground/60">Could not load stock history.</p>
      ) : events == null ? (
        <div className="mt-3 space-y-2" role="status" aria-busy="true" aria-live="polite">
          <span className="sr-only">Loading stock history</span>
          <div className="h-4 w-full shimmer rounded" />
          <div className="h-4 w-5/6 shimmer rounded" />
          <div className="h-4 w-2/3 shimmer rounded" />
        </div>
      ) : events.length === 0 ? (
        <p className="mt-3 text-sm text-foreground/60">No stock changes recorded yet.</p>
      ) : (
        <ul className="mt-3 divide-y divide-foreground/10">
          {events.map((e) => (
            <li key={e.id} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2 text-sm">
              <span className="text-foreground/80">{REASON_LABELS[e.reason] ?? e.reason}</span>
              <span className="text-xs text-foreground/50">{new Date(e.createdAt).toLocaleString()}</span>
              <span className="w-full sm:w-auto tabular-nums">
                <span className={e.delta < 0 ? 'font-semibold text-red-600' : 'font-semibold text-emerald-600'}>
                  {e.delta > 0 ? `+${e.delta}` : e.delta}
                </span>
                <span className="text-foreground/50"> · {e.previousQuantity} → {e.newQuantity}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
