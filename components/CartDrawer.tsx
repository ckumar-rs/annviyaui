import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useCart, type CartItem } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { CartLineCustomizationTags } from '@/components/CartLineCustomizationTags';
import { CartQuantityControls } from '@/components/CartQuantityControls';
import { ProductImage } from '@/components/ProductImage';
import { OrderTotalsBreakdown } from '@/components/OrderTotalsBreakdown';
import { notificationService } from '@/services/notificationService';
import { storeSettingsService } from '@/services/storeSettingsService';
import { useStorefrontSettings } from '@/hooks/useStorefrontSettings';
import { IMAGE_SIZES } from '@/lib/imageSizes';
import {
  dedupeGuestCartLines,
  getCartLineOptions,
  sameCartVariant,
  type CustomizableLine,
} from '@/services/productCustomizationService';
import { ADMIN_SHOPPING_BLOCKED_MESSAGE, isAdminUser } from '@/lib/adminShopping';
import { CartUpsells } from '@/components/CartUpsells';
import { FreeShipUnlockUpsells } from '@/components/FreeShipUnlockUpsells';
import { CartDrawerSkeleton } from '@/components/skeletons/AppSkeletons';
import { captureAbandonedCartSnapshot } from '@/lib/captureAbandonedCart';
import {
  FREE_SHIPPING_THRESHOLD_USD,
  freeShippingProgress,
  freeShippingRemaining,
} from '@/lib/freeShipping';
import { useCurrency } from '@/context/CurrencyContext';

function isRecentlyAdded(
  line: CustomizableLine & { productId: string },
  lastAdded: Omit<CartItem, 'id'> | null
): boolean {
  if (!lastAdded) return false;
  return line.productId === lastAdded.productId && sameCartVariant(line, lastAdded);
}

export function CartDrawer() {
  const router = useRouter();
  const { format, paymentCurrency } = useCurrency();
  const { isAuthenticated, user } = useAuth();
  const {
    items,
    subtotal,
    tax,
    itemCount,
    loading,
    isDrawerOpen,
    lastAddedItem,
    closeDrawer,
    removeItem,
    updateQuantity,
  } = useCart();

  const adminShoppingBlocked = isAuthenticated && isAdminUser(user);
  const cartLines = useMemo(() => dedupeGuestCartLines(items), [items]);
  const lineCount = cartLines.length;
  const justAdded = lastAddedItem != null;
  const [freeShipAt, setFreeShipAt] = useState(FREE_SHIPPING_THRESHOLD_USD);
  const freeShipRemaining = freeShippingRemaining(subtotal, freeShipAt);
  const freeShipProgress = freeShippingProgress(subtotal, freeShipAt);
  const [standardShip, setStandardShip] = useState(0);
  const { storefront } = useStorefrontSettings();
  const codEnabled = !!storefront?.codEnabled;

  useEffect(() => {
    storeSettingsService
      .getShipping()
      .then((s) => {
        setStandardShip(s.standardUsd);
        if (typeof s.freeShippingThresholdUsd === 'number') {
          setFreeShipAt(s.freeShippingThresholdUsd);
        }
      })
      .catch(() => setStandardShip(0));
  }, []);

  const estShipping = freeShipRemaining > 0 ? standardShip : 0;
  const estTotal = subtotal + tax + estShipping;

  useEffect(() => {
    if (!isDrawerOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeDrawer();
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isDrawerOpen, closeDrawer]);

  // Capture abandoned cart when drawer closes with items (logged-in email).
  const drawerWasOpen = useRef(false);
  useEffect(() => {
    if (drawerWasOpen.current && !isDrawerOpen && user?.email && cartLines.length > 0) {
      captureAbandonedCartSnapshot(
        user.email,
        cartLines.map((i) => ({
          productId: i.productId,
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          image: i.image,
          selectedColor: i.selectedColor,
          selectedSize: i.selectedSize,
        })),
        paymentCurrency
      );
    }
    drawerWasOpen.current = isDrawerOpen;
  }, [isDrawerOpen, user?.email, cartLines]);

  const handleCheckout = () => {
    if (adminShoppingBlocked) {
      notificationService.error(ADMIN_SHOPPING_BLOCKED_MESSAGE);
      return;
    }
    if (cartLines.length === 0) {
      notificationService.error('Cart is empty');
      return;
    }

    closeDrawer();
    router.push(isAuthenticated ? '/checkout' : '/guest-checkout');
  };

  if (!isDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-[70]" role="presentation">
      <button
        type="button"
        aria-label="Close cart"
        className="drawer-backdrop-in absolute inset-0 bg-black/55 backdrop-blur-[2px]"
        onClick={closeDrawer}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
        className="drawer-panel-in absolute flex flex-col overflow-hidden border-slate-200 bg-white shadow-2xl backdrop-blur-xl
          inset-x-0 bottom-0 max-h-[88vh] rounded-t-3xl border-t
          sm:inset-x-auto sm:inset-y-0 sm:right-0 sm:bottom-auto sm:h-full sm:max-h-none sm:w-full sm:max-w-md sm:rounded-none sm:rounded-l-3xl sm:border-l sm:border-t-0"
      >
        <div className="shrink-0 px-5 pt-5 pb-4 border-b border-slate-200">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-foreground/20 sm:hidden" aria-hidden />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1">
                {justAdded && (
                  <span className="check-pop inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/20 text-emerald-500">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                  </span>
                )}
                <h2 id="cart-drawer-title" className="text-xl font-bold text-foreground truncate">
                  {justAdded ? 'Added to your cart' : 'Your cart'}
                </h2>
              </div>
              <p className="text-sm text-foreground/60">
                {lineCount === 0
                  ? 'No items yet'
                  : `${itemCount} ${itemCount === 1 ? 'item' : 'items'} · ${format(subtotal)} subtotal`}
              </p>
            </div>
            <button
              type="button"
              onClick={closeDrawer}
              className="shrink-0 rounded-xl p-2 text-foreground/60 hover:text-foreground hover:bg-foreground/10 transition-colors touch-manipulation"
              aria-label="Close"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 min-h-0">
          {loading && cartLines.length === 0 ? (
            <CartDrawerSkeleton />
          ) : cartLines.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-foreground/5 border border-slate-200">
                <svg className="h-8 w-8 text-foreground/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                  />
                </svg>
              </div>
              <p className="text-foreground font-semibold mb-1">Your cart is empty</p>
              <p className="text-sm text-foreground/60 mb-6">Add something you love — it&apos;ll show up here.</p>
              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  router.push('/best-sellers');
                }}
                className="px-5 py-2.5 rounded-xl bg-button text-button-text font-semibold hover:bg-button-200 transition-colors touch-manipulation"
              >
                Browse best sellers
              </button>
            </div>
          ) : (
            <ul className="space-y-3">
              {cartLines.map((item) => {
                const highlighted = isRecentlyAdded(item, lastAddedItem);
                return (
                  <li
                    key={item.id}
                    className={`flex min-w-0 gap-3 overflow-hidden rounded-2xl border p-3 transition-all duration-300 ${
                      highlighted
                        ? 'check-pop border-emerald-500/40 bg-emerald-500/10 ring-1 ring-emerald-500/20'
                        : 'border-foreground/15 bg-white'
                    }`}
                  >
                    <div className="relative h-20 w-20 shrink-0 rounded-xl overflow-hidden border border-slate-200">
                      <ProductImage
                        src={item.image}
                        alt={item.name}
                        sizes={IMAGE_SIZES.cartDrawerThumb}
                        className="object-contain p-1"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-foreground break-words line-clamp-2">{item.name}</p>
                        <button
                          type="button"
                          onClick={() => removeItem(item.productId, getCartLineOptions(item))}
                          className="shrink-0 text-foreground/40 hover:text-red-400 transition-colors p-1 -mr-1 touch-manipulation"
                          aria-label={`Remove ${item.name}`}
                        >
                          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                      <CartLineCustomizationTags line={item} />
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <CartQuantityControls
                          compact
                          quantity={item.quantity}
                          disabled={loading}
                          onDecrement={() =>
                            updateQuantity(item.productId, item.quantity - 1, getCartLineOptions(item))
                          }
                          onIncrement={() =>
                            updateQuantity(item.productId, item.quantity + 1, getCartLineOptions(item))
                          }
                        />
                        <p className="text-sm font-bold text-button tabular-nums shrink-0">
                          {format(item.price * item.quantity)}
                        </p>
                      </div>
                      <p className="text-xs text-foreground/50 mt-1 tabular-nums">
                        {format(item.price)} each
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {cartLines.length > 0 ? (
            <div className="px-5 pb-3">
              <FreeShipUnlockUpsells
                compact
                subtotal={subtotal}
                excludeProductIds={cartLines.map((l) => l.productId)}
              />
              <CartUpsells compact productIds={cartLines.map((l) => l.productId)} />
            </div>
          ) : null}
        </div>

        {cartLines.length > 0 && (
          <div className="shrink-0 border-t border-slate-200 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] bg-white">
            <div className="mb-4 rounded-2xl border border-teal-700/15 bg-teal-50/70 px-3.5 py-3">
              <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-teal-950">
                  {freeShipRemaining > 0
                    ? `${format(freeShipRemaining)} away from free shipping`
                    : "You've unlocked free shipping"}
                </span>
                <span className="tabular-nums text-teal-800/70">{format(freeShipAt)}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-teal-900/10">
                <div
                  className="progress-fill h-full rounded-full bg-teal-700"
                  style={{ width: `${freeShipProgress}%` }}
                />
              </div>
            </div>
            <OrderTotalsBreakdown
              className="mb-4"
              subtotal={subtotal}
              tax={tax}
              shipping={estShipping}
              total={estTotal}
              freeShippingUnlocked={freeShipRemaining <= 0}
              codEnabled={codEnabled}
              shippingLabel={freeShipRemaining > 0 ? 'standard' : undefined}
            />

            {adminShoppingBlocked && (
              <p className="mb-3 rounded-xl border border-gold-500/30 bg-gold-500/10 px-3 py-2 text-xs text-foreground/80">
                {ADMIN_SHOPPING_BLOCKED_MESSAGE}
              </p>
            )}

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleCheckout}
                disabled={loading || adminShoppingBlocked}
                className="w-full rounded-xl bg-button py-3.5 text-button-text font-semibold hover:bg-button-200 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation"
              >
                {loading ? 'Updating…' : 'Checkout'}
              </button>
              <Link
                href="/cart"
                onClick={closeDrawer}
                className="w-full rounded-xl border border-slate-200 py-3 text-center text-sm font-semibold text-foreground hover:border-button/40 hover:text-button transition-colors touch-manipulation"
              >
                View full cart
              </Link>
              <button
                type="button"
                onClick={closeDrawer}
                className="w-full py-2 text-sm font-medium text-foreground/60 hover:text-foreground transition-colors touch-manipulation"
              >
                Continue shopping
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
