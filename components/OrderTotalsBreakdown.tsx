import { useCurrency } from '@/context/CurrencyContext';

type Props = {
  subtotal: number;
  tax: number;
  shipping: number;
  discount?: number;
  total: number;
  freeShippingUnlocked?: boolean;
  codEnabled?: boolean;
  shippingLabel?: string;
  className?: string;
};

/** Transparent totals before pay — cart drawer / cart page / checkout. */
export function OrderTotalsBreakdown({
  subtotal,
  tax,
  shipping,
  discount = 0,
  total,
  freeShippingUnlocked,
  codEnabled,
  shippingLabel,
  className = '',
}: Props) {
  const { format } = useCurrency();

  return (
    <div className={`space-y-2 text-sm ${className}`}>
      <div className="flex justify-between text-foreground/70">
        <span>Subtotal</span>
        <span className="font-semibold tabular-nums text-foreground">{format(subtotal)}</span>
      </div>
      <div className="flex justify-between gap-3 text-foreground/70">
        <span>Shipping{shippingLabel ? ` · ${shippingLabel}` : ''}</span>
        <span className="font-semibold tabular-nums text-foreground text-right">
          {freeShippingUnlocked || shipping <= 0 ? (
            <span className="text-teal-700">Free</span>
          ) : (
            format(shipping)
          )}
        </span>
      </div>
      <div className="flex justify-between text-foreground/70">
        <span>Estimated tax</span>
        <span className="font-semibold tabular-nums text-foreground">{format(tax)}</span>
      </div>
      {discount > 0 && (
        <div className="flex justify-between text-foreground/70">
          <span>Discount</span>
          <span className="font-semibold tabular-nums text-teal-700">−{format(discount)}</span>
        </div>
      )}
      <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-foreground">
        <span>Est. total</span>
        <span className="tabular-nums text-button">{format(total)}</span>
      </div>
      {codEnabled && (
        <p className="text-[11px] leading-relaxed text-foreground/55">
          Cash on Delivery available at checkout — final shipping may vary by destination.
        </p>
      )}
    </div>
  );
}
