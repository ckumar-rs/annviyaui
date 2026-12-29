import { useCurrency } from '@/context/CurrencyContext';

type Props = {
  name: string;
  price: number;
  stock: number;
  addingToCart: boolean;
  buyingNow: boolean;
  disabled: boolean;
  onAddToCart: () => void;
  onBuyNow: () => void;
  /** Show Apple Pay / Google Pay / Link hint when card gateway is on. */
  expressPayAvailable?: boolean;
  expressPayLabel?: string | null;
};

/** Mobile sticky CTA bar — Flipkart/Amazon PDP pattern + express pay signal. */
export function PdpStickyBuyBar({
  name,
  price,
  stock,
  addingToCart,
  buyingNow,
  disabled,
  onAddToCart,
  onBuyNow,
  expressPayAvailable = false,
  expressPayLabel,
}: Props) {
  const { format } = useCurrency();
  if (stock <= 0) return null;

  return (
    // Sit above MobileBottomNav (z-50) so CTAs stay tappable — see .bottom-pdp-sticky
    <div className="bottom-pdp-sticky fixed inset-x-0 z-40 border-t border-slate-200 bg-white/95 p-3 shadow-[0_-8px_30px_rgba(15,23,42,0.08)] backdrop-blur md:hidden">
      <div className="mx-auto flex max-w-lg items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-slate-500">{name}</p>
          <p className="text-base font-bold tabular-nums text-teal-700">{format(price)}</p>
          {expressPayAvailable && (
            <p className="truncate text-[10px] font-medium text-slate-500">
              {expressPayLabel
                ? `${expressPayLabel} · Apple Pay / Google Pay at checkout`
                : 'Apple Pay / Google Pay at checkout'}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onAddToCart}
          disabled={disabled || addingToCart || buyingNow}
          className="touch-manipulation shrink-0 rounded-xl border-2 border-teal-700 px-3 py-2.5 text-sm font-semibold text-teal-800 disabled:opacity-40"
          aria-label="Add to cart"
        >
          {addingToCart ? '…' : 'Cart'}
        </button>
        <button
          type="button"
          onClick={onBuyNow}
          disabled={disabled || addingToCart || buyingNow}
          className="touch-manipulation shrink-0 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-40"
          aria-label="Buy now"
        >
          {buyingNow ? '…' : 'Buy Now'}
        </button>
      </div>
    </div>
  );
}
