import { useEffect, useMemo, useRef, useState } from 'react';
import { Elements, PaymentRequestButtonElement, useStripe } from '@stripe/react-stripe-js';
import type { PaymentRequest } from '@stripe/stripe-js';
import { useRouter } from 'next/router';
import { getStripe } from '@/services/stripeService';
import { guestService } from '@/services/guestService';
import { storeSettingsService } from '@/services/storeSettingsService';
import { notificationService } from '@/services/notificationService';
import { normalizePhoneNumber } from '@/lib/phone';
import { useRecaptcha } from '@/utils/useRecaptcha';
import { getApiErrorMessage } from '@/lib/apiError';
import { useStorefrontSettings } from '@/hooks/useStorefrontSettings';
import { useCurrency } from '@/context/CurrencyContext';

type Line = {
  productId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  selectedColor?: string;
  selectedSize?: string;
  customNumber?: string;
  writingColor?: string;
};

type Props = {
  line: Line;
  disabled?: boolean;
  className?: string;
};

function ExpressInner({ line, disabled, className }: Props) {
  const stripe = useStripe();
  const router = useRouter();
  const { executeRecaptcha } = useRecaptcha();
  const { paymentCurrency, convertFromUsd, region } = useCurrency();
  const [paymentRequest, setPaymentRequest] = useState<PaymentRequest | null>(null);
  const [available, setAvailable] = useState(false);
  const [shipCents, setShipCents] = useState(0);
  const lineRef = useRef(line);
  const executeRef = useRef(executeRecaptcha);
  lineRef.current = line;
  executeRef.current = executeRecaptcha;

  const productCents = useMemo(
    () => Math.max(50, Math.round(convertFromUsd(line.unitPrice * line.quantity) * 100)),
    [convertFromUsd, line.unitPrice, line.quantity]
  );

  useEffect(() => {
    storeSettingsService
      .getShipping()
      .then((s) => setShipCents(Math.round(Math.max(0, convertFromUsd(s.standardUsd)) * 100)))
      .catch(() => setShipCents(0));
  }, []);

  useEffect(() => {
    if (!stripe || disabled) {
      setPaymentRequest(null);
      setAvailable(false);
      return;
    }

    const totalCents = productCents + shipCents;
    const pr = stripe.paymentRequest({
      country: region === 'IND' ? 'IN' : region === 'EU' ? 'DE' : region === 'DXB' ? 'AE' : 'US',
      currency: paymentCurrency,
      total: { label: lineRef.current.name, amount: totalCents },
      displayItems: [
        { label: lineRef.current.name, amount: productCents },
        ...(shipCents > 0 ? [{ label: 'Shipping', amount: shipCents }] : []),
      ],
      requestPayerName: true,
      requestPayerEmail: true,
      requestPayerPhone: true,
      requestShipping: true,
      shippingOptions: [
        {
          id: 'standard',
          label: shipCents > 0 ? 'Standard shipping' : 'Free shipping',
          detail: 'Estimated — final total confirmed on payment',
          amount: shipCents,
        },
      ],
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

    pr.on('paymentmethod', async (ev) => {
      const current = lineRef.current;
      try {
        const email = ev.payerEmail?.trim();
        const name = ev.payerName?.trim() || 'Customer';
        const phoneRaw = ev.payerPhone?.trim() || '';
        const ship = ev.shippingAddress;
        if (!email || !ship?.addressLine?.[0] || !ship.city || !ship.postalCode || !ship.country) {
          ev.complete('fail');
          notificationService.error('Wallet did not return a complete shipping address');
          return;
        }

        const country = (ship.country || 'US').toUpperCase().slice(0, 2);
        const phone = normalizePhoneNumber(phoneRaw, country) || phoneRaw || '0000000000';
        const items = [
          {
            productId: current.productId,
            name: current.name,
            price: current.unitPrice,
            quantity: current.quantity,
            selectedColor: current.selectedColor,
            selectedSize: current.selectedSize,
            customNumber: current.customNumber,
            writingColor: current.writingColor,
          },
        ];

        const preview = await guestService.previewTotal(items, undefined, country);
        const captchaToken = await executeRef.current('guest_checkout');
        const res = await guestService.checkout({
          email,
          name,
          items,
          totalAmount: preview.totalAmount,
          currency: paymentCurrency,
          paymentMethod: 'card',
          captchaToken,
          shippingAddress: {
            addressLine1: ship.addressLine[0],
            addressLine2: ship.addressLine[1] || undefined,
            city: ship.city,
            state: ship.region || '',
            postalCode: ship.postalCode,
            country,
            phone,
          },
        });

        if (!res.clientSecret || !stripe) {
          ev.complete('fail');
          notificationService.error('Could not start wallet payment');
          return;
        }

        const { error, paymentIntent } = await stripe.confirmCardPayment(
          res.clientSecret,
          { payment_method: ev.paymentMethod.id },
          { handleActions: false }
        );

        if (error) {
          ev.complete('fail');
          notificationService.error(error.message || 'Payment failed');
          return;
        }

        if (paymentIntent?.status === 'requires_action') {
          const { error: actionError, paymentIntent: confirmed } = await stripe.confirmCardPayment(
            res.clientSecret
          );
          if (actionError || confirmed?.status !== 'succeeded') {
            ev.complete('fail');
            notificationService.error(actionError?.message || 'Authentication failed');
            return;
          }
        } else if (paymentIntent?.status !== 'succeeded') {
          ev.complete('fail');
          notificationService.error('Payment was not completed');
          return;
        }

        ev.complete('success');
        notificationService.success('Order placed');
        const code = res.orderCode;
        router.push(
          code ? `/guest-order-success?code=${encodeURIComponent(code)}` : '/guest-order-success'
        );
      } catch (err: unknown) {
        ev.complete('fail');
        notificationService.error(getApiErrorMessage(err, 'Express checkout failed'));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [stripe, productCents, shipCents, disabled, router]);

  if (!available || !paymentRequest) return null;

  return (
    <div className={className}>
      <p className="mb-2 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        Express checkout
      </p>
      <PaymentRequestButtonElement
        options={{
          paymentRequest,
          style: {
            paymentRequestButton: { type: 'buy', theme: 'dark', height: '44px' },
          },
        }}
      />
      <div className="relative py-1 text-center text-xs text-slate-400">
        <span className="relative z-[1] bg-white px-2">or</span>
        <span className="absolute inset-x-0 top-1/2 h-px bg-slate-200" aria-hidden />
      </div>
    </div>
  );
}

/** PDP-native Apple Pay / Google Pay (guest express via wallet shipping). */
export function PdpExpressPay(props: Props) {
  const { storefront } = useStorefrontSettings();
  const cardOn = Boolean(
    storefront?.cardEnabled && storefront.activePaymentProvider === 'stripe'
  );

  if (!cardOn || props.disabled) return null;

  return (
    <Elements stripe={getStripe()}>
      <ExpressInner {...props} />
    </Elements>
  );
}
