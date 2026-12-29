import { stripeService } from '@/services/stripeService';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export function parseRazorpayClientSecret(
  clientSecret: string
): { keyId: string; orderId: string } | null {
  if (!clientSecret.startsWith('razorpay:')) return null;
  const parts = clientSecret.split(':');
  if (parts.length < 3) return null;
  return { keyId: parts[1], orderId: parts.slice(2).join(':') };
}

export async function ensureRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (window.Razorpay) return true;
  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-razorpay-checkout]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Razorpay script failed')));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.dataset.razorpayCheckout = '1';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Razorpay script failed'));
    document.body.appendChild(script);
  });
  return !!window.Razorpay;
}

/** Opens Razorpay Checkout (UPI, cards, wallets, netbanking). */
export async function openStoreRazorpayCheckout(opts: {
  clientSecret: string;
  amount: number;
  currency: string;
  storeName: string;
}): Promise<{ orderId: string; orderCode: string }> {
  const parsed = parseRazorpayClientSecret(opts.clientSecret);
  if (!parsed) {
    throw new Error('Not a Razorpay checkout session.');
  }

  const ready = await ensureRazorpayScript();
  if (!ready || !window.Razorpay) {
    throw new Error('Razorpay Checkout could not load.');
  }

  return new Promise((resolve, reject) => {
    const rzp = new window.Razorpay!({
      key: parsed.keyId,
      amount: Math.round(opts.amount * 100),
      currency: (opts.currency || 'INR').toUpperCase(),
      name: opts.storeName || 'Store',
      description: 'Order payment',
      order_id: parsed.orderId,
      handler: async (response: {
        razorpay_payment_id: string;
        razorpay_order_id?: string;
        razorpay_signature?: string;
      }) => {
        try {
          const confirmed = await stripeService.confirmRazorpayCheckout({
            razorpayOrderId: response.razorpay_order_id || parsed.orderId,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature || '',
          });
          resolve(confirmed);
        } catch (err) {
          reject(err);
        }
      },
      modal: {
        ondismiss: () => reject(new Error('Payment cancelled')),
      },
    });
    rzp.open();
  });
}
