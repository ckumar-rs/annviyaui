import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { Layout } from '@/components/Layout';
import { SEO } from '@/components/SEO';
import { CartPageSkeleton } from '@/components/skeletons/AppSkeletons';
import { EmptyState } from '@/components/EmptyState';
import { useCart } from '@/context/CartContext';
import { conversionService, AbandonedCartRecover } from '@/services/conversionService';
import { notificationService } from '@/services/notificationService';
import { getApiErrorMessage } from '@/lib/apiError';
import { useCurrency } from '@/context/CurrencyContext';

export default function CartRecoverPage() {
  const { format } = useCurrency();
  const router = useRouter();
  const { addItem, openDrawer } = useCart();
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<AbandonedCartRecover | null>(null);
  const [error, setError] = useState<string | null>(null);
  const token = typeof router.query.token === 'string' ? router.query.token : '';

  useEffect(() => {
    if (!router.isReady) return;
    if (!token) {
      setError('Missing recovery token');
      setLoading(false);
      return;
    }
    conversionService
      .getRecover(token)
      .then(setCart)
      .catch((err) => setError(getApiErrorMessage(err, 'This recovery link is invalid or expired')))
      .finally(() => setLoading(false));
  }, [router.isReady, token]);

  const restore = async () => {
    if (!cart) return;
    try {
      for (const item of cart.items) {
        await addItem(
          {
            productId: item.productId,
            name: item.name,
            price: item.unitPrice,
            image: item.imageUrl || '',
            quantity: item.quantity,
            selectedColor: item.selectedColor,
            selectedSize: item.selectedSize,
          },
          { openDrawer: false, merge: 'add' }
        );
      }
      await conversionService.completeRecover(token);
      if (cart.discountCouponCode) {
        notificationService.success(`Cart restored. Try coupon ${cart.discountCouponCode} at checkout.`);
      } else {
        notificationService.success('Cart restored');
      }
      openDrawer?.();
      router.push('/cart');
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Could not restore cart'));
    }
  };

  if (loading) {
    return (
      <Layout>
        <CartPageSkeleton />
      </Layout>
    );
  }

  if (error || !cart) {
    return (
      <Layout>
        <SEO title="Cart recovery" noindex />
        <div className="page-shell py-16 max-w-lg mx-auto px-4">
          <EmptyState
            title="Link unavailable"
            description={error || 'We could not find that cart.'}
            action={{ label: 'Continue shopping', href: '/products' }}
          />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <SEO title="Restore your cart" noindex />
      <div className="page-shell py-10 max-w-lg mx-auto px-4">
        <h1 className="text-2xl font-bold text-foreground">Welcome back</h1>
        <p className="text-foreground/70 mt-2">
          We saved {cart.items.length} item{cart.items.length === 1 ? '' : 's'} for {cart.email}.
        </p>
        {cart.discountCouponCode ? (
          <p className="mt-3 rounded-xl border border-teal-700/20 bg-teal-50 px-3 py-2 text-sm text-teal-950">
            Use code <strong>{cart.discountCouponCode}</strong> at checkout.
          </p>
        ) : null}
        <ul className="mt-6 space-y-3">
          {cart.items.map((item, idx) => (
            <li key={`${item.productId}-${idx}`} className="flex justify-between gap-3 text-sm border-b border-foreground/10 pb-2">
              <span className="break-words text-foreground">
                {item.name} × {item.quantity}
              </span>
              <span className="tabular-nums shrink-0 text-foreground/70">
                {format(item.unitPrice * item.quantity)}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-4 font-semibold tabular-nums">
          Total {format(cart.cartTotal)}
        </p>
        <button
          type="button"
          onClick={restore}
          className="mt-6 w-full touch-manipulation rounded-xl bg-button py-3.5 font-semibold text-button-text"
        >
          Restore cart & checkout
        </button>
        <Link href="/products" className="mt-3 block text-center text-sm text-button">
          Keep browsing
        </Link>
      </div>
    </Layout>
  );
}
