import {
  FREE_SHIPPING_THRESHOLD_USD,
  freeShippingProgress,
  freeShippingRemaining,
} from '@/lib/freeShipping';
import { useCurrency } from '@/context/CurrencyContext';

type Props = {
  /** Cart + this line projected subtotal (before tax). */
  projectedSubtotal: number;
  className?: string;
};

/** PDP AOV nudge — show distance to free shipping before add-to-cart. */
export function PdpFreeShippingNudge({ projectedSubtotal, className = '' }: Props) {
  const { format } = useCurrency();
  const remaining = freeShippingRemaining(projectedSubtotal);
  const progress = freeShippingProgress(projectedSubtotal);
  const unlocked = remaining <= 0;

  return (
    <div
      className={`rounded-xl border px-3 py-2.5 ${
        unlocked
          ? 'border-teal-700/25 bg-teal-50 text-teal-900'
          : 'border-slate-200 bg-slate-50 text-slate-800'
      } ${className}`}
    >
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <p className="font-semibold">
          {unlocked
            ? 'Free shipping unlocked with this cart'
            : `${format(remaining)} away from free shipping`}
        </p>
        <span className="shrink-0 tabular-nums text-xs text-slate-500">
          {format(FREE_SHIPPING_THRESHOLD_USD)}
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200/80">
        <div
          className="h-full rounded-full bg-teal-700 transition-[width] duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
      {!unlocked && (
        <p className="mt-1.5 text-[11px] leading-snug text-slate-500">
          Add this item (or more) to cross {format(FREE_SHIPPING_THRESHOLD_USD)} and skip shipping.
        </p>
      )}
    </div>
  );
}
