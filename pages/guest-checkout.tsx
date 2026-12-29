import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { useRouter } from 'next/router';
import Image from 'next/image';
import { IMAGE_SIZES } from '@/lib/imageSizes';
import Link from 'next/link';
import { Layout } from '@/components/Layout';
import { SEO } from '@/components/SEO';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { guestService, GuestCheckoutPreview } from '@/services/guestService';
import { getStripe } from '@/services/stripeService';
import { notificationService } from '@/services/notificationService';
import { CustomizationPolicyNotice } from '@/components/CustomizationPolicyNotice';
import { useRecaptcha } from '@/utils/useRecaptcha';
import { Elements } from '@stripe/react-stripe-js';
import StripePaymentForm from '@/components/StripePaymentForm';
import { CheckoutPageSkeleton } from '@/components/skeletons/AppSkeletons';
import { dedupeGuestCartLines } from '@/services/productCustomizationService';
import { CountrySelect } from '@/components/CountrySelect';
import { postalCodePlaceholder, validatePostalCode } from '@/lib/postalCode';
import { normalizePhoneNumber, phonePlaceholder, validatePhoneNumber } from '@/lib/phone';
import { captureCheckoutGeo, type CheckoutGeo } from '@/lib/checkoutLocation';
import { CheckoutSteps } from '@/components/CheckoutSteps';
import {
  CheckoutPaymentMethodPicker,
  type CheckoutPaymentMethod,
} from '@/components/CheckoutPaymentMethodPicker';
import { CheckoutTrustBlock } from '@/components/CheckoutTrustBlock';
import { CheckoutLocationCapture } from '@/components/CheckoutLocationCapture';
import { storeSettingsService } from '@/services/storeSettingsService';
import { captureAbandonedCartSnapshot } from '@/lib/captureAbandonedCart';
import { AddressAutocomplete } from '@/components/AddressAutocomplete';
import { useStoreBrand, brandPageTitle } from '@/context/StoreBrandContext';
import {
  storefrontInputClassName,
  storefrontSelectClassName,
} from '@/lib/storefrontFormStyles';
import { useCurrency } from '@/context/CurrencyContext';
import {
  paymentMethodFromStorefront,
  useStorefrontSettings,
} from '@/hooks/useStorefrontSettings';


function isValidUuid(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id.trim());
}

export default function GuestCheckoutPage() {
  const { format, paymentCurrency } = useCurrency();
  const { storeName } = useStoreBrand();
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { items, subtotal, clearCart, ensureGuestCartLoaded } = useCart();
  const cartLines = useMemo(() => dedupeGuestCartLines(items), [items]);
  const { executeRecaptcha } = useRecaptcha();

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateVal, setStateVal] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('US');
  const [couponCode, setCouponCode] = useState('');
  const couponRef = useRef(couponCode);
  useEffect(() => {
    couponRef.current = couponCode;
  }, [couponCode]);

  const [preview, setPreview] = useState<GuestCheckoutPreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const { storefront, error: storefrontError } = useStorefrontSettings();
  const [paymentMethod, setPaymentMethod] = useState<CheckoutPaymentMethod>(() =>
    paymentMethodFromStorefront(storeSettingsService.peekStorefront())
  );
  const [checkoutGeo, setCheckoutGeo] = useState<CheckoutGeo>({});
  const [smsConsent, setSmsConsent] = useState(false);
  const [whatsappConsent, setWhatsappConsent] = useState(false);

  useEffect(() => {
    if (storefrontError) {
      notificationService.error('Could not load payment settings from the store.');
    }
  }, [storefrontError]);

  useEffect(() => {
    if (!storefront) return;
    setPaymentMethod((prev) => {
      if (prev === 'card' && storefront.cardEnabled) return prev;
      if (prev === 'cod' && storefront.codEnabled) return prev;
      return paymentMethodFromStorefront(storefront);
    });
  }, [storefront]);

  const mapItems = useCallback(() => {
    return cartLines.map((i) => ({
      productId: String(i.productId ?? '').trim(),
      name: i.name,
      price: i.price,
      quantity: i.quantity,
      selectedColor: i.selectedColor ?? undefined,
      selectedSize: i.selectedSize ?? undefined,
      customNumber: i.customNumber ?? undefined,
      writingColor: i.writingColor ?? undefined,
    }));
  }, [cartLines]);

  const runPreview = useCallback(async () => {
    if (cartLines.length === 0) return;
    for (const i of cartLines) {
      if (!isValidUuid(String(i.productId ?? ''))) {
        notificationService.error('Invalid product in cart. Please remove the item and add it again.');
        return;
      }
    }
    setPreviewLoading(true);
    try {
      const p = await guestService.previewTotal(
        mapItems(),
        couponRef.current.trim() || undefined,
        country.trim() || undefined
      );
      setPreview(p);
    } catch (e) {
      notificationService.apiError(e, 'Could not calculate order total');
      setPreview(null);
    } finally {
      setPreviewLoading(false);
    }
  }, [cartLines, mapItems, country]);

  useEffect(() => {
    if (isAuthenticated) {
      router.replace('/checkout');
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    if (!router.isReady || isAuthenticated) return;
    if (cartLines.length === 0) {
      // Buy Now may navigate before React state flushes; cookie is written sync in addItem
      if (!ensureGuestCartLoaded()) {
        router.replace('/cart');
      }
      return;
    }
    void runPreview();
  }, [router.isReady, isAuthenticated, cartLines.length, router, runPreview, ensureGuestCartLoaded]);

  useEffect(() => {
    if (cartLines.length === 0) return;
    void runPreview();
  }, [country, cartLines.length, runPreview]);

  const validateShipping = (): boolean => {
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      notificationService.error('Valid email is required');
      return false;
    }
    if (!name.trim()) {
      notificationService.error('Name is required');
      return false;
    }
    const phoneError = validatePhoneNumber(phone, country);
    if (phoneError) {
      notificationService.error(phoneError);
      return false;
    }
    if (!addressLine1.trim() || !city.trim() || !stateVal.trim() || !country.trim()) {
      notificationService.error('Please complete the shipping address');
      return false;
    }
    const postalError = validatePostalCode(postalCode, country);
    if (postalError) {
      notificationService.error(postalError);
      return false;
    }
    return true;
  };

  const handleStartPayment = async () => {
    if (!validateShipping()) return;
    if (!preview) {
      notificationService.error('Order totals are still loading. Please wait.');
      return;
    }
    if (!storefront) {
      notificationService.error('Payment settings are still loading.');
      return;
    }
    if (paymentMethod === 'cod' && !storefront.codEnabled) {
      notificationService.error('Cash on delivery is not available.');
      return;
    }
    if (paymentMethod === 'card' && !storefront.cardEnabled) {
      notificationService.error('Card payment is not configured for this store.');
      return;
    }

    captureAbandonedCartSnapshot(email, cartLines, paymentCurrency, {
      phone,
      smsConsent,
      whatsappConsent,
    });

    setSubmitLoading(true);
    try {
      const autoGeo = await captureCheckoutGeo();
      const geo: CheckoutGeo = {
        checkoutLatitude: checkoutGeo.checkoutLatitude ?? autoGeo.checkoutLatitude,
        checkoutLongitude: checkoutGeo.checkoutLongitude ?? autoGeo.checkoutLongitude,
      };
      const captchaToken = await executeRecaptcha('guest_checkout');
      const latest = await guestService.previewTotal(
        mapItems(),
        couponRef.current.trim() || undefined,
        country.trim()
      );
      setPreview(latest);

      const res = await guestService.checkout({
        email: email.trim(),
        name: name.trim(),
        items: mapItems(),
        totalAmount: latest.totalAmount,
        currency: paymentCurrency,
        couponCode: couponRef.current.trim() || undefined,
        captchaToken,
        checkoutLatitude: geo.checkoutLatitude,
        checkoutLongitude: geo.checkoutLongitude,
        paymentMethod,
        shippingAddress: {
          addressLine1: addressLine1.trim(),
          addressLine2: addressLine2.trim() || undefined,
          city: city.trim(),
          state: stateVal.trim(),
          postalCode: postalCode.trim(),
          country: country.trim(),
          phone: normalizePhoneNumber(phone, country) ?? phone.trim(),
        },
      });

      if (res.captchaWarning) {
        notificationService.info(res.captchaWarning);
      }

      if (paymentMethod === 'cod') {
        await clearCart();
        notificationService.success('Order placed — pay on delivery.');
        const q = new URLSearchParams();
        if (res.orderCode) q.set('orderCode', res.orderCode);
        if (res.orderId) q.set('orderId', String(res.orderId));
        router.push(`/guest-order-success?${q.toString()}`);
        return;
      }

      if (!res.clientSecret) {
        notificationService.error('Could not start card payment.');
        return;
      }
      setClientSecret(res.clientSecret);
      setShowPaymentForm(true);
    } catch (e) {
      notificationService.apiError(e, 'Could not start payment');
    } finally {
      setSubmitLoading(false);
    }
  };

  if (!router.isReady || isAuthenticated) {
    return (
      <Layout>
        <CheckoutPageSkeleton />
      </Layout>
    );
  }

  if (cartLines.length === 0) {
    return null;
  }

  return (
    <Layout>
      <SEO title={brandPageTitle('Guest checkout', storeName)} noindex nofollow />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 bg-primary min-h-screen">
        <div className="mb-8 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Guest checkout
            </h1>
            <Link href="/login" className="text-sm font-semibold text-teal-800 hover:underline">
              Sign in instead
            </Link>
          </div>
          <CheckoutSteps current={showPaymentForm ? 'payment' : 'shipping'} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl shadow-sm p-6 border border-slate-200">
              <h2 className="text-xl font-semibold text-foreground mb-1">Contact & shipping</h2>
              <p className="text-xs text-foreground/55 mb-4">
                We geocode your shipping address and may ask to use your device location when you pay (optional).
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-sm text-foreground/80">Email</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onBlur={() => {
                      if (email.trim() && cartLines.length > 0) {
                        captureAbandonedCartSnapshot(email, cartLines, paymentCurrency, {
                          phone,
                          smsConsent,
                          whatsappConsent,
                        });
                      }
                    }}
                    className={`mt-1 ${storefrontInputClassName}`}
                    autoComplete="email"
                  />
                </label>
                <label className="block">
                  <span className="text-sm text-foreground/80">Full name</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={`mt-1 ${storefrontInputClassName}`}
                    autoComplete="name"
                  />
                </label>
                <label className="block">
                  <span className="text-sm text-foreground/80">
                    Mobile number <span className="text-red-400">*</span>
                  </span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={phonePlaceholder(country)}
                    autoComplete="tel"
                    className={`mt-1 ${storefrontInputClassName}`}
                  />
                </label>
                <div className="md:col-span-2 space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Cart recovery (optional)
                  </p>
                  <label className="flex items-start gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={smsConsent}
                      onChange={(e) => setSmsConsent(e.target.checked)}
                    />
                    <span>Text me if I abandon checkout (SMS). Msg/data rates may apply.</span>
                  </label>
                  <label className="flex items-start gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={whatsappConsent}
                      onChange={(e) => setWhatsappConsent(e.target.checked)}
                    />
                    <span>Also send cart reminders over WhatsApp-style SMS when available.</span>
                  </label>
                </div>
                <label className="md:col-span-2 block">
                  <span className="text-sm text-foreground/80">Address line 1</span>
                  <AddressAutocomplete
                    value={addressLine1}
                    onChange={setAddressLine1}
                    onSelect={(s) => {
                      setAddressLine1(s.addressLine1);
                      if (s.city) setCity(s.city);
                      if (s.state) setStateVal(s.state);
                      if (s.postalCode) setPostalCode(s.postalCode);
                      if (s.country) setCountry(s.country);
                    }}
                    className="mt-1"
                    inputClassName={storefrontInputClassName}
                    required
                  />
                </label>
                <label className="md:col-span-2 block">
                  <span className="text-sm text-foreground/80">Address line 2 (optional)</span>
                  <input
                    type="text"
                    value={addressLine2}
                    onChange={(e) => setAddressLine2(e.target.value)}
                    className={`mt-1 ${storefrontInputClassName}`}
                  />
                </label>
                <label className="block">
                  <span className="text-sm text-foreground/80">City</span>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className={`mt-1 ${storefrontInputClassName}`}
                  />
                </label>
                <label className="block">
                  <span className="text-sm text-foreground/80">State / Province</span>
                  <input
                    type="text"
                    value={stateVal}
                    onChange={(e) => setStateVal(e.target.value)}
                    className={`mt-1 ${storefrontInputClassName}`}
                  />
                </label>
                <label className="block">
                  <span className="text-sm text-foreground/80">Postal code</span>
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder={postalCodePlaceholder(country)}
                    autoComplete="postal-code"
                    maxLength={20}
                    className={`mt-1 ${storefrontInputClassName}`}
                  />
                </label>
                <label className="block">
                  <span className="text-sm text-foreground/80">Country</span>
                  <CountrySelect
                    value={country}
                    onChange={setCountry}
                    className={`mt-1 ${storefrontSelectClassName}`}
                    required
                  />
                </label>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm p-6 border border-slate-200">
              <h2 className="text-xl font-semibold text-foreground mb-4">Coupon</h2>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="Code"
                  className={`flex-1 min-w-0 ${storefrontInputClassName}`}
                />
                <button
                  type="button"
                  onClick={() => void runPreview()}
                  disabled={previewLoading}
                  className="min-h-[44px] touch-manipulation px-4 py-2 bg-white border border-slate-300 rounded-lg text-foreground hover:bg-slate-50"
                >
                  {previewLoading ? '…' : 'Apply'}
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm p-6 border border-slate-200">
              <h2 className="text-xl font-semibold text-foreground mb-4">Items</h2>
              <div className="space-y-4">
                {cartLines.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-3 sm:gap-4 border-b border-slate-200 pb-4 min-w-0 overflow-hidden"
                  >
                    <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden bg-white shrink-0">
                      <Image
                        src={item.image || '/icons/icon-192x192.png'}
                        alt={item.name}
                        fill
                        sizes={IMAGE_SIZES.cartThumb}
                        className="object-contain p-1"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-foreground break-words">{item.name}</p>
                      {(item.selectedColor || item.selectedSize || item.customNumber || item.writingColor) && (
                        <div className="flex flex-wrap gap-2 mt-1">
                          {item.selectedColor && (
                            <span className="text-xs px-2 py-0.5 bg-button/10 text-button border border-button/20 rounded-md">
                              Color: {item.selectedColor}
                            </span>
                          )}
                          {item.selectedSize && (
                            <span className="text-xs px-2 py-0.5 bg-button/10 text-button border border-button/20 rounded-md">
                              Size: {item.selectedSize}
                            </span>
                          )}
                          {item.customNumber && (
                            <span className="text-xs px-2 py-0.5 bg-button/10 text-button border border-button/20 rounded-md">
                              Number: {item.customNumber}
                            </span>
                          )}
                          {item.writingColor && (
                            <span className="text-xs px-2 py-0.5 bg-button/10 text-button border border-button/20 rounded-md">
                              Writing: {item.writingColor}
                            </span>
                          )}
                        </div>
                      )}
                      <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                        <p className="text-sm text-foreground/70">Qty {item.quantity}</p>
                        <p className="font-semibold text-button tabular-nums shrink-0">
                          {format(item.price * item.quantity)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-sm p-6 sticky top-24 border border-slate-200">
              <h2 className="text-2xl font-bold text-foreground mb-4">Order summary</h2>
              {previewLoading && (
                <div className="mb-6 space-y-2" role="status" aria-busy="true" aria-live="polite">
                  <span className="sr-only">Calculating order total</span>
                  <div className="h-4 shimmer rounded" />
                  <div className="h-4 shimmer rounded" />
                  <div className="h-5 w-1/2 shimmer rounded" />
                </div>
              )}
              {preview && !previewLoading && (
                <div className="space-y-2 mb-6 text-foreground/90">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{format(preview.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span>{format(preview.shipping ?? 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Tax (10%)</span>
                    <span>{format(preview.tax)}</span>
                  </div>
                  {preview.couponApplied && (
                    <p className="text-sm text-gold-500">Coupon applied</p>
                  )}
                  <div className="border-t border-slate-200 pt-2 flex justify-between text-xl font-bold text-button">
                    <span>Total</span>
                    <span>{format(preview.totalAmount)}</span>
                  </div>
                  <CustomizationPolicyNotice items={items} className="pt-3" />
                </div>
              )}
              <p className="text-xs text-foreground/60 mb-4">
                Cart subtotal (before tax): {format(subtotal)} — tax, discounts, and final payable total are calculated at checkout.
              </p>

              <CheckoutLocationCapture
                value={checkoutGeo}
                onChange={setCheckoutGeo}
                className="mb-4"
              />

              <CheckoutTrustBlock className="mb-4" />

              {!storefront ? (
                <div className="mb-4 space-y-2" role="status" aria-busy="true" aria-live="polite">
                  <span className="sr-only">Loading payment options</span>
                  <div className="h-12 shimmer rounded-xl" />
                  <div className="h-12 shimmer rounded-xl" />
                </div>
              ) : (
                <CheckoutPaymentMethodPicker
                  value={paymentMethod}
                  onChange={setPaymentMethod}
                  cardEnabled={storefront.cardEnabled}
                  codEnabled={storefront.codEnabled}
                  activeProvider={storefront.activePaymentProvider}
                  onlineLabel={storefront.onlineCheckoutLabel}
                  onlineDescription={storefront.onlineCheckoutDescription}
                  className="mb-4"
                />
              )}

              <button
                type="button"
                onClick={() => void handleStartPayment()}
                disabled={
                  submitLoading ||
                  previewLoading ||
                  !preview ||
                  !storefront ||
                  (!storefront.cardEnabled && !storefront.codEnabled)
                }
                className="w-full min-h-[44px] py-4 bg-button text-button-text rounded-xl font-semibold hover:bg-button-200 disabled:opacity-50 touch-manipulation"
              >
                {submitLoading
                  ? 'Starting…'
                  : paymentMethod === 'cod'
                    ? 'Place order (COD)'
                    : 'Continue to card payment'}
              </button>

              {storefront && (
                <p className="mt-2.5 text-center text-xs leading-relaxed text-foreground/55">
                  {paymentMethod === 'cod' && storefront.codEnabled
                    ? 'Cash on Delivery — pay when your order arrives.'
                    : storefront.cardEnabled
                      ? `Secure checkout via ${
                          storefront.onlineCheckoutLabel ||
                          (storefront.activePaymentProvider === 'razorpay'
                            ? 'Razorpay'
                            : 'Stripe')
                        }${storefront.codEnabled ? ' · COD also available' : ''}.`
                      : storefront.codEnabled
                        ? 'Cash on Delivery is enabled for this store.'
                        : 'Payment options are loading…'}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {showPaymentForm && clientSecret && preview && (
        <Elements
          stripe={getStripe()}
          options={{
            clientSecret,
            appearance: {
              theme: 'night',
              variables: {
                colorPrimary: '#c9a961',
                fontFamily: '"Inter", sans-serif',
              },
            },
          }}
        >
          <StripePaymentForm
            clientSecret={clientSecret}
            amount={preview.totalAmount}
            onSuccess={async (paymentIntentId) => {
              setShowPaymentForm(false);
              await clearCart();
              notificationService.success('Payment successful!');
              router.push(`/guest-order-success?payment_intent=${encodeURIComponent(paymentIntentId)}`);
            }}
            onError={(err) => {
              console.error(err);
            }}
            onCancel={() => {
              setShowPaymentForm(false);
              setClientSecret(null);
            }}
          />
        </Elements>
      )}
    </Layout>
  );
}
