type Props = {
  className?: string;
};

/** Delivery ETA + returns clarity above pay — reduces late-checkout drop-off. */
export function CheckoutTrustBlock({ className = '' }: Props) {
  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-slate-50/90 p-4 ${className}`}
      aria-label="Shipping and returns"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Delivery</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">Ships in 1–2 business days</p>
          <p className="mt-0.5 text-xs leading-snug text-slate-500">
            Most orders arrive in 5–8 business days. Tracking is emailed when available.
          </p>
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Returns</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">30-day easy returns</p>
          <p className="mt-0.5 text-xs leading-snug text-slate-500">
            Unused items in original packaging. Start a return from My Orders anytime.
          </p>
        </div>
      </div>
    </div>
  );
}
