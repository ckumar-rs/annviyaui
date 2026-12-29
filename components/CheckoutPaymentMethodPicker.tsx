export type CheckoutPaymentMethod = 'card' | 'cod';

type Props = {
  value: CheckoutPaymentMethod;
  onChange: (method: CheckoutPaymentMethod) => void;
  cardEnabled: boolean;
  codEnabled: boolean;
  activeProvider?: string | null;
  onlineLabel?: string | null;
  onlineDescription?: string | null;
  className?: string;
};

/** Online (gateway: UPI/cards/wallets) vs COD — never jump straight into card fields. */
export function CheckoutPaymentMethodPicker({
  value,
  onChange,
  cardEnabled,
  codEnabled,
  activeProvider,
  onlineLabel,
  onlineDescription,
  className = '',
}: Props) {
  const isRazorpay = activeProvider?.toLowerCase() === 'razorpay';
  const label =
    onlineLabel?.trim() ||
    (isRazorpay ? 'UPI / Cards / Wallets' : 'Card · Apple Pay · Google Pay');

  const description =
    onlineDescription?.trim() ||
    (isRazorpay
      ? 'Pay with UPI, card, netbanking, or wallets'
      : 'Apple Pay / Google Pay when available, or enter a card');

  if (!cardEnabled && !codEnabled) {
    return (
      <div className={`rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 ${className}`}>
        No payment methods are available. Ask the store admin to enable COD or configure a payment gateway.
      </div>
    );
  }

  return (
    <div className={className}>
      <label className="mb-3 block text-sm font-medium text-foreground">Payment method</label>
      <div className="space-y-3">
        {cardEnabled && (
          <label
            className={`flex cursor-pointer items-center rounded-lg border-2 p-4 transition-colors hover:bg-slate-50 ${
              value === 'card' ? 'border-button bg-button/10' : 'border-slate-200'
            }`}
          >
            <input
              type="radio"
              name="checkoutPaymentMethod"
              value="card"
              checked={value === 'card'}
              onChange={() => onChange('card')}
              className="h-4 w-4 text-button focus:ring-button"
            />
            <div className="ml-3 min-w-0 flex-1">
              <div className="font-semibold text-foreground">{label}</div>
              <div className="text-sm text-foreground/70">{description}</div>
            </div>
            <svg className="ml-3 h-6 w-6 shrink-0 text-foreground/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
              />
            </svg>
          </label>
        )}

        {codEnabled && (
          <label
            className={`flex cursor-pointer items-center rounded-lg border-2 p-4 transition-colors hover:bg-slate-50 ${
              value === 'cod' ? 'border-button bg-button/10' : 'border-slate-200'
            }`}
          >
            <input
              type="radio"
              name="checkoutPaymentMethod"
              value="cod"
              checked={value === 'cod'}
              onChange={() => onChange('cod')}
              className="h-4 w-4 text-button focus:ring-button"
            />
            <div className="ml-3 min-w-0 flex-1">
              <div className="font-semibold text-foreground">Cash on Delivery (COD)</div>
              <div className="text-sm text-foreground/70">Pay when you receive your order</div>
            </div>
            <svg className="ml-3 h-6 w-6 shrink-0 text-foreground/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
          </label>
        )}
      </div>
    </div>
  );
}
