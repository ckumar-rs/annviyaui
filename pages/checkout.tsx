import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import Image from 'next/image';
import { IMAGE_SIZES } from '@/lib/imageSizes';
import { Layout } from '@/components/Layout';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { stripeService, getStripe } from '@/services/stripeService';
import { couponService } from '@/services/couponService';
import { cartService } from '@/services/cartService';
import { notificationService } from '@/services/notificationService';
import { addressService, Address } from '@/services/addressService';
import { CheckoutPageSkeleton } from '@/components/skeletons/AppSkeletons';
import { Elements } from '@stripe/react-stripe-js';
import StripePaymentForm from '@/components/StripePaymentForm';
import { SEO } from '@/components/SEO';
import { CustomizationPolicyNotice } from '@/components/CustomizationPolicyNotice';
import { ADMIN_SHOPPING_BLOCKED_MESSAGE, isAdminUser } from '@/lib/adminShopping';
import { CountrySelect } from '@/components/CountrySelect';
import { countryService, Country } from '@/services/countryService';
import { postalCodePlaceholder, validatePostalCode } from '@/lib/postalCode';
import { normalizePhoneNumber, phonePlaceholder, validatePhoneNumber } from '@/lib/phone';
import { captureCheckoutGeo, type CheckoutGeo } from '@/lib/checkoutLocation';
import { CheckoutSteps } from '@/components/CheckoutSteps';
import { TrustStrip } from '@/components/TrustStrip';
import { CheckoutTrustBlock } from '@/components/CheckoutTrustBlock';
import { FreeShipUnlockUpsells } from '@/components/FreeShipUnlockUpsells';
import {
  CheckoutPaymentMethodPicker,
  type CheckoutPaymentMethod,
} from '@/components/CheckoutPaymentMethodPicker';
import { CheckoutLocationCapture } from '@/components/CheckoutLocationCapture';
import { storeSettingsService } from '@/services/storeSettingsService';
import { captureAbandonedCartSnapshot } from '@/lib/captureAbandonedCart';
import { AddressAutocomplete } from '@/components/AddressAutocomplete';
import { openStoreRazorpayCheckout, parseRazorpayClientSecret } from '@/lib/razorpayCheckout';
import { useStoreBrand, brandPageTitle } from '@/context/StoreBrandContext';
import {
  storefrontInputClassName,
  storefrontPrimaryButtonClassName,
  storefrontSelectClassName,
} from '@/lib/storefrontFormStyles';
import { useCurrency } from '@/context/CurrencyContext';
import {
  paymentMethodFromStorefront,
  useStorefrontSettings,
} from '@/hooks/useStorefrontSettings';

export default function Checkout() {
  const { format, paymentCurrency, convertFromUsd } = useCurrency();
  const { storeName, config: brandConfig } = useStoreBrand();
  const { isAuthenticated, user, loading: authLoading } = useAuth();
  const { items, total, subtotal, clearCart, loading: cartLoading } = useCart();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [giftCardCode, setGiftCardCode] = useState('');
  const [appliedGiftCardCode, setAppliedGiftCardCode] = useState<string | null>(null);
  const [giftCardCredit, setGiftCardCredit] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  const [discount, setDiscount] = useState(0);
  const [tax, setTax] = useState(0);
  const [shipping, setShipping] = useState(0);
  const [finalTotal, setFinalTotal] = useState(total);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [applyingGiftCard, setApplyingGiftCard] = useState(false);
  const { storefront, error: storefrontError } = useStorefrontSettings();
  const [paymentMethod, setPaymentMethod] = useState<CheckoutPaymentMethod>(() =>
    paymentMethodFromStorefront(storeSettingsService.peekStorefront())
  );
  const [checkoutGeo, setCheckoutGeo] = useState<CheckoutGeo>({});

  // Address form state
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('US');
  const [countries, setCountries] = useState<Country[]>([]);
  const [saveAddress, setSaveAddress] = useState(true);

  // Stripe payment state (order is created after payment succeeds)
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);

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

  const resolveShippingCountry = useCallback((): string | undefined => {
    if (useNewAddress) {
      return country.trim() || undefined;
    }
    const addr = savedAddresses.find((a) => a.id === selectedAddressId);
    return addr?.country?.trim() || undefined;
  }, [country, savedAddresses, selectedAddressId, useNewAddress]);

  /** Align tax/discount/total with server cart (same rules as payment validation). */
  const syncCartTotals = useCallback(
    async (couponCodeArg?: string | null, giftCardCodeArg?: string | null) => {
      try {
        const summary = await cartService.getCart(
          couponCodeArg || undefined,
          resolveShippingCountry(),
          giftCardCodeArg || undefined
        );
        setTax(summary.tax);
        setShipping(summary.shipping ?? 0);
        setDiscount(summary.discount);
        setGiftCardCredit(summary.giftCardCredit ?? 0);
        setFinalTotal(summary.total);
        setShowPaymentForm(false);
        setClientSecret(null);
      } catch (e) {
        console.error('Failed to sync cart totals', e);
      }
    },
    [resolveShippingCountry]
  );

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      router.push('/login?redirect=' + encodeURIComponent('/checkout'));
      return;
    }

    if (isAdminUser(user)) {
      notificationService.error(ADMIN_SHOPPING_BLOCKED_MESSAGE);
      router.push('/admin');
      return;
    }

    if (cartLoading) return;

    if (items.length === 0) {
      router.push('/cart');
      return;
    }

    // Pre-fill name and email from user
    if (user?.name) setFullName(user.name);
    if (user?.email) setEmail(user.email);

    // Load saved addresses
    const loadAddresses = async () => {
      try {
        const addresses = await addressService.getUserAddresses();
        setSavedAddresses(addresses);
        // Auto-select default address
        const defaultAddr = addresses.find(a => a.isDefault);
        if (defaultAddr) {
          setSelectedAddressId(defaultAddr.id);
        } else if (addresses.length > 0) {
          setSelectedAddressId(addresses[0].id);
        } else {
          setUseNewAddress(true);
        }
      } catch (error) {
        // No saved addresses, show new address form
        setUseNewAddress(true);
      }
    };
    loadAddresses();
    countryService.list().then(setCountries).catch(() => setCountries([]));
  }, [authLoading, cartLoading, items.length, isAuthenticated, router, user]);

  useEffect(() => {
    if (useNewAddress || !selectedAddressId) return;
    const addr = savedAddresses.find((a) => a.id === selectedAddressId);
    if (addr?.phone) {
      setPhone(addr.phone);
    }
  }, [selectedAddressId, savedAddresses, useNewAddress]);

  useEffect(() => {
    if (!isAuthenticated || items.length === 0) return;
    void syncCartTotals(appliedCoupon?.code ?? null, appliedGiftCardCode);
  }, [
    isAuthenticated,
    items.length,
    total,
    appliedCoupon?.code,
    appliedGiftCardCode,
    syncCartTotals,
    country,
    selectedAddressId,
    useNewAddress,
    savedAddresses,
  ]);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      notificationService.error('Please enter a coupon code');
      return;
    }

    setApplyingCoupon(true);
    try {
      const coupon = await couponService.validate(couponCode);
      setAppliedCoupon(coupon);
      await syncCartTotals(coupon.code, appliedGiftCardCode);
      notificationService.success('Coupon applied successfully!');
    } catch (error: any) {
      notificationService.error(
        error.response?.data?.message || 'Invalid coupon code'
      );
      setAppliedCoupon(null);
      await syncCartTotals(null, appliedGiftCardCode);
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleApplyGiftCard = async () => {
    if (!giftCardCode.trim()) {
      notificationService.error('Please enter a gift card code');
      return;
    }
    setApplyingGiftCard(true);
    try {
      const { giftCardService } = await import('@/services/giftCardService');
      const preview = await giftCardService.preview(giftCardCode.trim(), finalTotal || total);
      if (preview.applicableAmount <= 0) {
        notificationService.error('Gift card has no usable balance for this order');
        return;
      }
      setAppliedGiftCardCode(preview.code);
      await syncCartTotals(appliedCoupon?.code ?? null, preview.code);
      notificationService.success(`Gift card applied (−${format(preview.applicableAmount)})`);
    } catch (error: any) {
      notificationService.error(
        error.response?.data?.message || 'Invalid gift card'
      );
      setAppliedGiftCardCode(null);
      await syncCartTotals(appliedCoupon?.code ?? null, null);
    } finally {
      setApplyingGiftCard(false);
    }
  };

  const resolveShippingAddressId = async (): Promise<string | undefined> => {
    if (items.length === 0) {
      notificationService.error('Cart is empty');
      return undefined;
    }

    let shippingAddressId: string | undefined;

    if (useNewAddress) {
      if (!fullName.trim()) {
        notificationService.error('Please enter your full name');
        return undefined;
      }
      if (!email.trim()) {
        notificationService.error('Please enter your email address');
        return undefined;
      }
      const phoneError = validatePhoneNumber(phone, country);
      if (phoneError) {
        notificationService.error(phoneError);
        return undefined;
      }
      if (!addressLine1.trim()) {
        notificationService.error('Please enter your street address');
        return undefined;
      }
      if (!city.trim()) {
        notificationService.error('Please enter your city');
        return undefined;
      }
      if (!state.trim()) {
        notificationService.error('Please enter your state/province');
        return undefined;
      }
      if (!country.trim()) {
        notificationService.error('Please select your country');
        return undefined;
      }
      const postalError = validatePostalCode(postalCode, country);
      if (postalError) {
        notificationService.error(postalError);
        return undefined;
      }

      try {
        const newAddress = await addressService.createAddress({
          addressLine1: addressLine1.trim(),
          addressLine2: addressLine2.trim() || undefined,
          city: city.trim(),
          state: state.trim(),
          postalCode: postalCode.trim(),
          country: country.trim(),
          phone: normalizePhoneNumber(phone, country) ?? phone.trim(),
          isDefault: saveAddress && savedAddresses.length === 0,
        });
        shippingAddressId = newAddress.id;
      } catch {
        notificationService.error('Failed to save address. Please try again.');
        return undefined;
      }
    } else {
      if (!selectedAddressId) {
        notificationService.error('Please select a shipping address');
        return undefined;
      }
      const selected = savedAddresses.find((a) => a.id === selectedAddressId);
      const phoneCountry = selected?.country?.trim() || country;
      const phoneError = validatePhoneNumber(phone, phoneCountry);
      if (phoneError) {
        notificationService.error(phoneError);
        return undefined;
      }
      const normalizedPhone = normalizePhoneNumber(phone, phoneCountry) ?? phone.trim();
      if (selected && (selected.phone?.trim() ?? '') !== normalizedPhone) {
        try {
          await addressService.updateAddress(selectedAddressId, { phone: normalizedPhone });
          setSavedAddresses((prev) =>
            prev.map((a) => (a.id === selectedAddressId ? { ...a, phone: normalizedPhone } : a))
          );
        } catch {
          notificationService.error('Failed to save mobile number on your address.');
          return undefined;
        }
      }
      shippingAddressId = selectedAddressId;
    }

    return shippingAddressId;
  };

  const handleCheckout = async () => {
    const shippingAddressId = await resolveShippingAddressId();
    if (!shippingAddressId) return;

    captureAbandonedCartSnapshot(email || user?.email || '', items, paymentCurrency);

    setLoading(true);
    try {
      const autoGeo = await captureCheckoutGeo();
      const geo: CheckoutGeo = {
        checkoutLatitude: checkoutGeo.checkoutLatitude ?? autoGeo.checkoutLatitude,
        checkoutLongitude: checkoutGeo.checkoutLongitude ?? autoGeo.checkoutLongitude,
      };
      if (!storefront) {
        notificationService.error('Payment settings are still loading.');
        return;
      }
      if (paymentMethod === 'cod') {
        if (!storefront.codEnabled) {
          notificationService.error('Cash on delivery is not available.');
          return;
        }
        const result = await stripeService.createCodOrder(
          finalTotal,
          paymentCurrency,
          appliedCoupon?.code,
          shippingAddressId,
          geo,
          appliedGiftCardCode || undefined
        );

        notificationService.success(result.message || 'Order placed successfully!');
        router.push(`/order-success?orderId=${result.orderId}&orderCode=${result.orderCode}`);
      } else {
        if (!storefront.cardEnabled) {
          notificationService.error('Card payment is not configured for this store.');
          return;
        }
        const paymentIntent = await stripeService.createPaymentIntent(
          finalTotal,
          paymentCurrency,
          appliedCoupon?.code,
          shippingAddressId,
          geo,
          appliedGiftCardCode || undefined
        );

        const secret = String(paymentIntent.clientSecret || '');
        if (parseRazorpayClientSecret(secret)) {
          const confirmed = await openStoreRazorpayCheckout({
            clientSecret: secret,
            amount: convertFromUsd(finalTotal),
            currency: paymentCurrency,
            storeName: storefront.paymentProviderDisplayName
              ? `${storefront.paymentProviderDisplayName} checkout`
              : 'Store',
          });
          notificationService.success('Payment successful!');
          router.push(
            `/order-success?orderId=${confirmed.orderId}&orderCode=${encodeURIComponent(confirmed.orderCode)}`
          );
          return;
        }

        setClientSecret(secret);
        setShowPaymentForm(true);
      }
    } catch (error: any) {
      console.error('Checkout error:', error);
      console.error('Error response:', error.response);
      notificationService.error(
        error.response?.data?.message || error.message || 'Failed to process checkout'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleStripeHostedCheckout = async () => {
    if (paymentMethod !== 'card') {
      notificationService.info('Select Credit/Debit Card to use hosted checkout.');
      return;
    }
    if (!storefront?.cardEnabled) {
      notificationService.error('Card payment is not configured for this store.');
      return;
    }
    const shippingAddressId = await resolveShippingAddressId();
    if (!shippingAddressId) return;

    setLoading(true);
    try {
      const autoGeo = await captureCheckoutGeo();
      const geo: CheckoutGeo = {
        checkoutLatitude: checkoutGeo.checkoutLatitude ?? autoGeo.checkoutLatitude,
        checkoutLongitude: checkoutGeo.checkoutLongitude ?? autoGeo.checkoutLongitude,
      };
      const { url } = await stripeService.createCheckoutSession(
        appliedCoupon?.code,
        shippingAddressId,
        paymentCurrency,
        geo
      );
      window.location.href = url;
    } catch (error: any) {
      console.error('Hosted checkout error:', error);
      notificationService.error(
        error.response?.data?.message || error.message || 'Could not start Stripe Checkout'
      );
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated || items.length === 0) {
    return (
      <Layout>
        <CheckoutPageSkeleton />
      </Layout>
    );
  }

  return (
    <Layout>
      <SEO title={brandPageTitle('Checkout', storeName)} noindex nofollow />
      <TrustStrip settings={storefront} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 bg-primary min-h-screen">
        <div className="mb-8 space-y-5">
          <h1 className="text-3xl font-bold text-foreground">Checkout</h1>
          <CheckoutSteps current={showPaymentForm ? 'payment' : 'shipping'} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Order Summary */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl shadow-sm p-6 border border-slate-200">
              <div className="mb-6">
                <h2 className="text-xl font-bold text-foreground">Order Items</h2>
              </div>
              <div className="space-y-4">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-3 sm:gap-4 pb-4 border-b border-slate-200 last:border-b-0 min-w-0 overflow-hidden"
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
                      <h3 className="font-semibold text-foreground break-words">{item.name}</h3>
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

            {/* Shipping Address */}
            <div className="bg-white rounded-2xl shadow-sm p-6 border border-slate-200">
              <h2 className="text-xl font-bold text-foreground">Shipping Address</h2>
              <p className="text-xs text-foreground/55 mb-4">
                When you place the order, we may record your shipping location on a map and, if you allow it, where
                you are placing the order from.
              </p>

              {/* Saved Addresses */}
              {savedAddresses.length > 0 && (
                <div className="mb-4">
                  <div className="space-y-3 mb-4">
                    {savedAddresses.map((addr) => (
                      <label
                        key={addr.id}
                        className={`flex items-start p-4 border-2 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors ${
                          !useNewAddress && selectedAddressId === addr.id
                            ? 'border-button bg-button/10'
                            : 'border-slate-200'
                        }`}
                      >
                        <input
                          type="radio"
                          name="shippingAddress"
                          checked={!useNewAddress && selectedAddressId === addr.id}
                          onChange={() => {
                            setSelectedAddressId(addr.id);
                            setUseNewAddress(false);
                          }}
                          className="w-4 h-4 mt-1 text-button focus:ring-button"
                        />
                        <div className="ml-3 flex-1">
                          <div className="font-semibold text-foreground">
                            {addr.addressLine1}
                            {addr.isDefault && (
                              <span className="ml-2 text-xs px-2 py-0.5 bg-button/20 text-button rounded-full">
                                Default
                              </span>
                            )}
                          </div>
                          {addr.addressLine2 && (
                            <div className="text-sm text-foreground/70">{addr.addressLine2}</div>
                          )}
                          <div className="text-sm text-foreground/70">
                            {addr.city}, {addr.state} {addr.postalCode}
                          </div>
                          <div className="text-sm text-foreground/70">
                            {countryService.countryName(addr.country, countries) || addr.country}
                          </div>
                          {addr.phone && (
                            <div className="text-sm text-foreground/70">Phone: {addr.phone}</div>
                          )}
                        </div>
                      </label>
                    ))}

                    {/* New Address option */}
                    <label
                      className={`flex items-center p-4 border-2 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors ${
                        useNewAddress ? 'border-button bg-button/10' : 'border-slate-200'
                      }`}
                    >
                      <input
                        type="radio"
                        name="shippingAddress"
                        checked={useNewAddress}
                        onChange={() => setUseNewAddress(true)}
                        className="w-4 h-4 text-button focus:ring-button"
                      />
                      <div className="ml-3">
                        <div className="font-semibold text-foreground">+ Add New Address</div>
                      </div>
                    </label>
                  </div>
                </div>
              )}

              {!useNewAddress && savedAddresses.length > 0 && (
                <div className="mb-4">
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Mobile number <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={phonePlaceholder(
                      savedAddresses.find((a) => a.id === selectedAddressId)?.country || country
                    )}
                    autoComplete="tel"
                    className={storefrontInputClassName}
                  />
                  <p className="text-xs text-foreground/60 mt-1">
                    Used for delivery updates and order notifications.
                  </p>
                </div>
              )}

              {/* New Address Form */}
              {useNewAddress && (
                <div className="space-y-4">
                  {/* Name & Email row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-2">
                        Full Name <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="John Doe"
                        className={storefrontInputClassName}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-2">
                        Email <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="john@example.com"
                        className={storefrontInputClassName}
                      />
                    </div>
                  </div>

                  {/* Phone */}
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Mobile number <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={phonePlaceholder(country)}
                      autoComplete="tel"
                      className={storefrontInputClassName}
                    />
                  </div>

                  {/* Address Line 1 */}
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Street Address <span className="text-red-400">*</span>
                    </label>
                    <AddressAutocomplete
                      value={addressLine1}
                      onChange={setAddressLine1}
                      onSelect={(s) => {
                        setAddressLine1(s.addressLine1);
                        if (s.city) setCity(s.city);
                        if (s.state) setState(s.state);
                        if (s.postalCode) setPostalCode(s.postalCode);
                        if (s.country) setCountry(s.country);
                      }}
                      placeholder="123 Main Street"
                      inputClassName={storefrontInputClassName}
                      required
                    />
                  </div>

                  {/* Address Line 2 */}
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Apartment, Suite, etc. <span className="text-foreground/40">(optional)</span>
                    </label>
                    <input
                      type="text"
                      value={addressLine2}
                      onChange={(e) => setAddressLine2(e.target.value)}
                      placeholder="Apt 4B, Floor 2"
                      className={storefrontInputClassName}
                    />
                  </div>

                  {/* City & State row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-2">
                        City <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="New York"
                        className={storefrontInputClassName}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-2">
                        State / Province <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="text"
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        placeholder="New York"
                        className={storefrontInputClassName}
                      />
                    </div>
                  </div>

                  {/* Postal Code & Country row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-2">
                        ZIP / Postal Code <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="text"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        placeholder={postalCodePlaceholder(country)}
                        autoComplete="postal-code"
                        maxLength={20}
                        className={storefrontInputClassName}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-2">
                        Country <span className="text-red-400">*</span>
                      </label>
                      <CountrySelect
                        value={country}
                        onChange={setCountry}
                        className={storefrontSelectClassName}
                        required
                      />
                    </div>
                  </div>

                  {/* Save Address checkbox */}
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveAddress}
                      onChange={(e) => setSaveAddress(e.target.checked)}
                      className="w-4 h-4 rounded text-button focus:ring-button border-foreground/30"
                    />
                    <span className="text-sm text-foreground/70">Save this address for future orders</span>
                  </label>
                </div>
              )}
            </div>
          </div>

          {/* Order Total & Coupon */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-sm p-6 sticky top-4 border border-slate-200">
              <div className="mb-6">
                <h2 className="text-xl font-bold text-foreground">Order Summary</h2>
              </div>

              {/* Coupon Code */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-foreground mb-2">
                  Coupon Code
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="Enter code"
                    className={`flex-1 min-w-0 ${storefrontInputClassName} disabled:opacity-50`}
                    disabled={!!appliedCoupon}
                  />
                  <button
                    onClick={handleApplyCoupon}
                    disabled={applyingCoupon || !!appliedCoupon}
                    className="min-h-[44px] touch-manipulation px-4 py-2 bg-button text-button-text rounded-lg hover:bg-button-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-semibold"
                  >
                    {applyingCoupon ? '...' : appliedCoupon ? 'Applied' : 'Apply'}
                  </button>
                </div>
                {appliedCoupon && (
                  <div className="mt-2 text-sm text-gold-500 font-medium">
                    Coupon {appliedCoupon.code} applied! (−{format(discount)})
                  </div>
                )}
              </div>

              {brandConfig?.giftCardsEnabled ? (
                <div className="mb-6">
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Gift card / store credit
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={giftCardCode}
                      onChange={(e) => setGiftCardCode(e.target.value.toUpperCase())}
                      placeholder="Gift card code"
                      className={`flex-1 min-w-0 ${storefrontInputClassName} disabled:opacity-50`}
                      disabled={!!appliedGiftCardCode}
                    />
                    <button
                      type="button"
                      onClick={handleApplyGiftCard}
                      disabled={applyingGiftCard || !!appliedGiftCardCode}
                      className="min-h-[44px] touch-manipulation shrink-0 px-4 py-2 bg-button text-button-text rounded-lg font-semibold disabled:opacity-50"
                    >
                      {applyingGiftCard ? '...' : appliedGiftCardCode ? 'Applied' : 'Apply'}
                    </button>
                  </div>
                  {giftCardCredit > 0 ? (
                    <p className="mt-2 text-sm text-gold-500 font-medium">
                      Gift card credit −{format(giftCardCredit)}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {/* Price Breakdown */}
              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-foreground/70">
                  <span>Subtotal</span>
                  <span className="text-foreground">{format(subtotal)}</span>
                </div>
                <div className="flex justify-between text-foreground/70">
                  <span>Shipping</span>
                  <span className="text-foreground">
                    {shipping > 0 ? format(shipping) : 'Enter address'}
                  </span>
                </div>
                <div className="flex justify-between text-foreground/70">
                  <span>Tax (10%)</span>
                  <span className="text-foreground">{format(tax)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-gold-500 font-semibold">
                    <span>Discount</span>
                    <span>−{format(discount)}</span>
                  </div>
                )}
                {giftCardCredit > 0 && (
                  <div className="flex justify-between text-gold-500 font-semibold">
                    <span>Gift card</span>
                    <span>−{format(giftCardCredit)}</span>
                  </div>
                )}
                <div className="border-t border-slate-200 pt-3">
                  <div className="flex justify-between text-xl font-bold text-button">
                    <span>Total</span>
                    <span>{format(finalTotal)}</span>
                  </div>
                </div>
                <CustomizationPolicyNotice items={items} className="pt-3" />
              </div>

              <CheckoutLocationCapture
                value={checkoutGeo}
                onChange={setCheckoutGeo}
                className="mb-6"
              />

              <FreeShipUnlockUpsells
                className="mb-6"
                subtotal={subtotal}
                excludeProductIds={items.map((i) => i.productId)}
              />
              <CheckoutTrustBlock className="mb-6" />

              {!storefront ? (
                <div className="mb-6 space-y-2" role="status" aria-busy="true" aria-live="polite">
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
                  className="mb-6"
                />
              )}

              <button
                type="button"
                disabled={
                  loading ||
                  !storefront ||
                  (!storefront.cardEnabled && !storefront.codEnabled)
                }
                className={`${storefrontPrimaryButtonClassName} w-full text-base`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  void handleCheckout();
                }}
              >
                {loading
                  ? 'Processing…'
                  : paymentMethod === 'cod'
                    ? 'Place Order (COD)'
                    : 'Proceed to Payment'}
              </button>

              {storefront && (
                <p className="mt-2.5 text-center text-xs leading-relaxed text-foreground/55">
                  {paymentMethod === 'cod' && storefront.codEnabled
                    ? 'Cash on Delivery — pay when your order arrives.'
                    : storefront.cardEnabled
                      ? storefront.activePaymentProvider === 'razorpay'
                        ? `Secure checkout via ${
                            storefront.onlineCheckoutLabel || 'Razorpay'
                          } (UPI, cards, wallets)${
                            storefront.codEnabled ? ' · COD also available' : ''
                          }.`
                        : `Secure checkout — Apple Pay / Google Pay when available, or card${
                            storefront.codEnabled ? ' · COD also available' : ''
                          }.`
                      : storefront.codEnabled
                        ? 'Cash on Delivery is enabled for this store.'
                        : 'Payment options are loading…'}
                </p>
              )}

              {paymentMethod === 'card' && storefront?.cardEnabled && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    void handleStripeHostedCheckout();
                  }}
                  disabled={loading}
                  className="w-full min-h-[44px] mt-3 py-3 bg-white border border-slate-300 text-foreground rounded-xl font-semibold hover:bg-slate-50 transition-all disabled:opacity-50 touch-manipulation"
                >
                  {storefront.activePaymentProvider === 'razorpay'
                    ? 'Pay on Razorpay hosted checkout'
                    : 'Pay on secure hosted checkout'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Stripe Payment Modal (card gateway only — Razorpay opens its own UPI/card widget) */}
      {showPaymentForm && clientSecret && !parseRazorpayClientSecret(clientSecret) && (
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
            amount={finalTotal}
            onSuccess={(paymentIntentId) => {
              setShowPaymentForm(false);
              notificationService.success('Payment successful! Finalizing your order…');
              router.push(
                `/order-success?payment_intent=${encodeURIComponent(paymentIntentId)}`
              );
            }}
            onError={(error) => {
              console.error('Payment error:', error);
              // Keep modal open so user can retry
            }}
            onCancel={() => {
              setShowPaymentForm(false);
              setClientSecret(null);
              notificationService.info('Payment cancelled. Your cart is unchanged.');
            }}
          />
        </Elements>
      )}
    </Layout>
  );
}

