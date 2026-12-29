import { useEffect, useMemo, useRef, useState } from 'react';
import { PaymentRequestButtonElement, useStripe } from '@stripe/react-stripe-js';
import type { PaymentRequest } from '@stripe/stripe-js';

type Props = {
  clientSecret: string;
  amount: number;
  currency?: string;
  country?: string;
  label?: string;
  onSuccess: (paymentIntentId: string) => void;
  onError: (message: string) => void;
  disabled?: boolean;
};

/** Apple Pay / Google Pay via Stripe Payment Request Button (when available). */
export function ExpressWalletButton({
  clientSecret,
  amount,
  currency = 'inr',
  country = 'IN',
  label = 'Tillwise',
  onSuccess,
  onError,
  disabled,
}: Props) {
  const stripe = useStripe();
  const [paymentRequest, setPaymentRequest] = useState<PaymentRequest | null>(null);
  const [available, setAvailable] = useState(false);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  onSuccessRef.current = onSuccess;
  onErrorRef.current = onError;

  const cents = useMemo(() => Math.max(50, Math.round(amount * 100)), [amount]);

  useEffect(() => {
    if (!stripe || disabled || amount <= 0) {
      setPaymentRequest(null);
      setAvailable(false);
      return;
    }

    const pr = stripe.paymentRequest({
      country: country.toUpperCase().slice(0, 2),
      currency: currency.toLowerCase(),
      total: { label, amount: cents },
      requestPayerName: true,
      requestPayerEmail: true,
    });

    let cancelled = false;
    pr.canMakePayment()
      .then((result) => {
        if (cancelled) return;
        if (result) {
          setPaymentRequest(pr);
          setAvailable(true);
        } else {
          setPaymentRequest(null);
          setAvailable(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPaymentRequest(null);
          setAvailable(false);
        }
      });

    pr.on('paymentmethod', async (event) => {
      try {
        const { error, paymentIntent } = await stripe.confirmCardPayment(
          clientSecret,
          { payment_method: event.paymentMethod.id },
          { handleActions: false }
        );
        if (error) {
          event.complete('fail');
          onErrorRef.current(error.message || 'Wallet payment failed');
          return;
        }
        if (paymentIntent?.status === 'requires_action') {
          const { error: actionError, paymentIntent: confirmed } =
            await stripe.confirmCardPayment(clientSecret);
          if (actionError) {
            event.complete('fail');
            onErrorRef.current(actionError.message || 'Authentication failed');
            return;
          }
          event.complete('success');
          if (confirmed?.status === 'succeeded') onSuccessRef.current(confirmed.id);
          else onErrorRef.current('Payment was not completed');
          return;
        }
        event.complete('success');
        if (paymentIntent?.status === 'succeeded') onSuccessRef.current(paymentIntent.id);
        else onErrorRef.current('Payment was not completed');
      } catch (err: unknown) {
        event.complete('fail');
        onErrorRef.current(err instanceof Error ? err.message : 'Wallet payment failed');
      }
    });

    return () => {
      cancelled = true;
    };
  }, [stripe, clientSecret, cents, currency, country, label, amount, disabled]);

  if (!available || !paymentRequest) return null;

  return (
    <div className="mb-5 space-y-3 rounded-xl border border-teal-200/80 bg-teal-50/40 p-3">
      <div className="text-center">
        <p className="text-xs font-bold uppercase tracking-wide text-teal-900">
          Fastest · Apple Pay / Google Pay
        </p>
        <p className="mt-0.5 text-[11px] text-teal-800/80">One tap — no card typing</p>
      </div>
      <PaymentRequestButtonElement
        options={{
          paymentRequest,
          style: {
            paymentRequestButton: {
              type: 'buy',
              theme: 'dark',
              height: '48px',
            },
          },
        }}
      />
      <div className="relative py-1 text-center text-xs text-slate-500">
        <span className="relative z-[1] bg-teal-50 px-2">or enter card details</span>
        <span className="absolute inset-x-0 top-1/2 h-px bg-slate-200" aria-hidden />
      </div>
    </div>
  );
}
