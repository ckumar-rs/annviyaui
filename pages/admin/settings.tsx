import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { AdminShell } from '@/components/admin/AdminShell';
import { useAuth } from '@/context/AuthContext';
import { canManageStore, isStoreOwner } from '@/lib/storeAccess';
import { SEO } from '@/components/SEO';
import { AdminFormSkeleton } from '@/components/skeletons/AppSkeletons';
import { notificationService } from '@/services/notificationService';
import {
  storeSettingsService,
  type StorefrontSettings,
  type MetaMessagingSettings,
  type WhatsAppSettings,
} from '@/services/storeSettingsService';
import { getApiBaseUrl } from '@/services/apiBaseUrl';
import {
  adminInputClassName,
  adminLabelClassName,
  adminPrimaryButtonClassName,
  adminSecondaryButtonClassName,
  adminSelectClassName,
} from '@/lib/adminFormStyles';
import { invalidateSalesTaxRateCache } from '@/hooks/useSalesTaxRate';
import { StoreCurrencySettingsFields } from '@/components/admin/StoreCurrencySettingsFields';
import { MarketplaceLogo } from '@/components/MarketplaceLogo';
import {
  catalogUsdToStoreInput,
  isCurrencyRegion,
  parseCurrencyRegions,
  storeInputToCatalogUsd,
  type CurrencyRegion,
} from '@/lib/currency';
import { useCurrency } from '@/context/CurrencyContext';
import { platformService, type ThemeOption } from '@/services/platformService';
import { useStoreBrand } from '@/context/StoreBrandContext';
import { adminDashboardHref } from '@/lib/adminDashboard';
import {
  socialAuthService,
  type StoreSocialAuthSettings,
} from '@/services/socialAuthService';
import { imageService } from '@/services/imageService';
import { getApiErrorMessage } from '@/lib/apiError';

export default function AdminStoreSettings() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const { refresh: refreshBrand } = useStoreBrand();
  const { refreshStoreCurrency, code } = useCurrency();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingCurrency, setSavingCurrency] = useState(false);
  const [savingStorefront, setSavingStorefront] = useState(false);
  const [savingIdentity, setSavingIdentity] = useState(false);
  const [savingSocial, setSavingSocial] = useState(false);
  const [savingWhatsApp, setSavingWhatsApp] = useState(false);
  const [testingWhatsApp, setTestingWhatsApp] = useState(false);
  const [savingMeta, setSavingMeta] = useState(false);
  const [testingMeta, setTestingMeta] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [storeName, setStoreName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#1a4334');
  const [secondaryColor, setSecondaryColor] = useState('#0f241c');
  const [themeId, setThemeId] = useState('default');
  const [themes, setThemes] = useState<ThemeOption[]>([]);
  const [taxPercent, setTaxPercent] = useState('');
  const [shippingStandard, setShippingStandard] = useState('');
  const [shippingInternational, setShippingInternational] = useState('');
  const [freeShipThreshold, setFreeShipThreshold] = useState('75');
  const [currencyEnabled, setCurrencyEnabled] = useState<CurrencyRegion[]>(['IND']);
  const [currencyDefault, setCurrencyDefault] = useState<CurrencyRegion>('IND');
  const [storefront, setStorefront] = useState<StorefrontSettings | null>(() =>
    storeSettingsService.peekStorefront()
  );
  const [social, setSocial] = useState<StoreSocialAuthSettings | null>(null);
  const [googleOverrideId, setGoogleOverrideId] = useState('');
  const [googleOverrideSecret, setGoogleOverrideSecret] = useState('');
  const [appleOverrideId, setAppleOverrideId] = useState('');
  const [whatsapp, setWhatsapp] = useState<WhatsAppSettings | null>(null);
  const [whatsappEnabled, setWhatsappEnabled] = useState(false);
  const [whatsappPhoneNumberId, setWhatsappPhoneNumberId] = useState('');
  const [whatsappBusinessPhone, setWhatsappBusinessPhone] = useState('');
  const [whatsappCountry, setWhatsappCountry] = useState('IN');
  const [whatsappVerifyToken, setWhatsappVerifyToken] = useState('');
  const [whatsappAccessToken, setWhatsappAccessToken] = useState('');
  const [whatsappAppSecret, setWhatsappAppSecret] = useState('');
  const [whatsappTestPhone, setWhatsappTestPhone] = useState('919876543210');
  const [whatsappTestText, setWhatsappTestText] = useState('HELP');
  const [whatsappTestReplies, setWhatsappTestReplies] = useState<string[]>([]);
  const [meta, setMeta] = useState<MetaMessagingSettings | null>(null);
  const [facebookEnabled, setFacebookEnabled] = useState(false);
  const [instagramEnabled, setInstagramEnabled] = useState(false);
  const [facebookPageId, setFacebookPageId] = useState('');
  const [facebookPageUsername, setFacebookPageUsername] = useState('');
  const [instagramAccountId, setInstagramAccountId] = useState('');
  const [instagramUsername, setInstagramUsername] = useState('');
  const [facebookPageAccessToken, setFacebookPageAccessToken] = useState('');
  const [facebookVerifyToken, setFacebookVerifyToken] = useState('');
  const [facebookAppSecret, setFacebookAppSecret] = useState('');
  const [metaTestChannel, setMetaTestChannel] = useState<'messenger' | 'instagram'>('messenger');
  const [metaTestFrom, setMetaTestFrom] = useState('fb-test-buyer');
  const [metaTestText, setMetaTestText] = useState('HELP');
  const [metaTestReplies, setMetaTestReplies] = useState<string[]>([]);
  const [amazonShopUrl, setAmazonShopUrl] = useState('');
  const [flipkartShopUrl, setFlipkartShopUrl] = useState('');
  const [zeptoShopUrl, setZeptoShopUrl] = useState('');
  const [meeshoShopUrl, setMeeshoShopUrl] = useState('');
  const [savingMarketplaces, setSavingMarketplaces] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !isStoreOwner(user)) {
      router.replace(
        !isAuthenticated
          ? '/login?redirect=' + encodeURIComponent(router.asPath)
          : canManageStore(user)
            ? '/admin'
            : '/'
      );
      return;
    }

    Promise.all([
      storeSettingsService.getSalesTax(),
      storeSettingsService.getShipping(),
      storeSettingsService.getStorefront(),
      storeSettingsService.getCurrency(),
      platformService.getStorefrontConfig(),
      platformService.listThemes().catch(() => [] as ThemeOption[]),
      socialAuthService.getStoreSettings().catch(() => null),
      storeSettingsService.getWhatsApp().catch(() => null),
      storeSettingsService.getMetaMessaging().catch(() => null),
      storeSettingsService.getMarketplaceSettings().catch(() => null),
    ])
      .then(([tax, ship, sf, currency, identity, themeList, socialSettings, whatsappSettings, metaSettings, marketplaceSettings]) => {
        setTaxPercent(String(tax.salesTaxPercent));
        const enabled = parseCurrencyRegions(currency.enabledRegions);
        const storeRegion = isCurrencyRegion(currency.defaultRegion)
          ? currency.defaultRegion
          : enabled[0] ?? 'IND';
        setShippingStandard(catalogUsdToStoreInput(ship.standardUsd, storeRegion));
        setShippingInternational(catalogUsdToStoreInput(ship.internationalUsd, storeRegion));
        setFreeShipThreshold(catalogUsdToStoreInput(ship.freeShippingThresholdUsd ?? 75, storeRegion));
        setCurrencyEnabled(enabled);
        setCurrencyDefault(storeRegion);
        setStorefront(sf);
        setStoreName(identity.storeName?.trim() || '');
        setLogoUrl(identity.logoUrl?.trim() || '');
        setPrimaryColor(identity.primaryColor?.trim() || '#1a4334');
        setSecondaryColor(identity.secondaryColor?.trim() || '#0f241c');
        setThemeId(identity.themeId?.trim() || 'default');
        setThemes(themeList);
        if (socialSettings) {
          setSocial(socialSettings);
          setGoogleOverrideId(socialSettings.tenantGoogle?.clientId || '');
          setAppleOverrideId(socialSettings.tenantApple?.clientId || '');
        }
        if (whatsappSettings) {
          setWhatsapp(whatsappSettings);
          setWhatsappEnabled(whatsappSettings.enabled);
          setWhatsappPhoneNumberId(whatsappSettings.phoneNumberId || '');
          setWhatsappBusinessPhone(whatsappSettings.businessPhone || '');
          setWhatsappCountry(whatsappSettings.defaultCountry || 'IN');
        }
        if (metaSettings) {
          setMeta(metaSettings);
          setFacebookEnabled(metaSettings.facebookEnabled);
          setInstagramEnabled(metaSettings.instagramEnabled);
          setFacebookPageId(metaSettings.pageId || '');
          setFacebookPageUsername(metaSettings.pageUsername || '');
          setInstagramAccountId(metaSettings.instagramAccountId || '');
          setInstagramUsername(metaSettings.instagramUsername || '');
        }
        if (marketplaceSettings) {
          const hrefFor = (id: string) => {
            const shop = marketplaceSettings.shops.find((item) => item.id === id);
            return shop?.customUrl ? shop.href : '';
          };
          setAmazonShopUrl(hrefFor('amazon'));
          setFlipkartShopUrl(hrefFor('flipkart'));
          setZeptoShopUrl(hrefFor('zepto'));
          setMeeshoShopUrl(hrefFor('meesho'));
        }
      })
      .catch(() => notificationService.error('Failed to load store settings'))
      .finally(() => setLoading(false));
  }, [authLoading, isAuthenticated, user, router]);

  const uploadLogo = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingLogo(true);
    try {
      const url = await imageService.uploadImage(file);
      setLogoUrl(url);
      notificationService.success('Logo uploaded — save branding to apply');
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Logo upload failed'));
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleIdentitySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!storeName.trim()) {
      notificationService.error('Store name is required');
      return;
    }
    setSavingIdentity(true);
    try {
      await Promise.all([
        platformService.updateStoreIdentity(storeName.trim()),
        platformService.updateBranding({
          logoUrl: logoUrl.trim() || undefined,
          primaryColor,
          secondaryColor,
          themeId,
        }),
      ]);
      const saved = await platformService.getStorefrontConfig();
      setStoreName(saved.storeName?.trim() || '');
      setLogoUrl(saved.logoUrl?.trim() || '');
      setPrimaryColor(saved.primaryColor?.trim() || primaryColor);
      setSecondaryColor(saved.secondaryColor?.trim() || secondaryColor);
      setThemeId(saved.themeId?.trim() || themeId);
      await refreshBrand();
      notificationService.success('Store branding updated');
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Failed to save branding'));
    } finally {
      setSavingIdentity(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsedTax = parseFloat(taxPercent);
    const parsedStandard = storeInputToCatalogUsd(shippingStandard, currencyDefault);
    const parsedInternational = storeInputToCatalogUsd(shippingInternational, currencyDefault);
    const parsedFreeShip = storeInputToCatalogUsd(freeShipThreshold, currencyDefault);
    if (Number.isNaN(parsedTax) || parsedTax < 0 || parsedTax > 100) {
      notificationService.error('Enter a tax percent between 0 and 100');
      return;
    }
    if (
      parsedStandard == null ||
      parsedInternational == null ||
      parsedStandard < 0 ||
      parsedInternational < 0
    ) {
      notificationService.error('Enter valid shipping amounts (0 or greater)');
      return;
    }
    if (parsedFreeShip == null || parsedFreeShip < 0) {
      notificationService.error('Enter a valid free-shipping threshold');
      return;
    }
    setSaving(true);
    try {
      const [tax, ship, free] = await Promise.all([
        storeSettingsService.updateSalesTax(parsedTax),
        storeSettingsService.updateShipping(parsedStandard, parsedInternational),
        storeSettingsService.updateFreeShippingThreshold(parsedFreeShip),
      ]);
      setTaxPercent(String(tax.salesTaxPercent));
      setShippingStandard(catalogUsdToStoreInput(ship.standardUsd, currencyDefault));
      setShippingInternational(catalogUsdToStoreInput(ship.internationalUsd, currencyDefault));
      setFreeShipThreshold(catalogUsdToStoreInput(free.freeShippingThresholdUsd, currencyDefault));
      invalidateSalesTaxRateCache();
      notificationService.success('Tax & shipping updated');
    } catch {
      notificationService.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleStorefrontSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!storefront) {
      notificationService.error('Settings have not loaded from the database yet.');
      return;
    }
    if (!storefront.helpComposerHeadline.trim()) {
      notificationService.error('Headline is required');
      return;
    }
    if (!storefront.helpComposerPlaceholder.trim()) {
      notificationService.error('Placeholder is required');
      return;
    }
    setSavingStorefront(true);
    try {
      // SaaS plan pricing is marketed off-storefront only.
      const saved = await storeSettingsService.updateStorefront({
        ...storefront,
        footerShowPricing: false,
      });
      setStorefront(saved);
      notificationService.success('Storefront settings updated');
    } catch {
      notificationService.error('Failed to save storefront settings');
    } finally {
      setSavingStorefront(false);
    }
  };

  const toggle = (key: keyof StorefrontSettings) => {
    setStorefront((prev) => {
      if (!prev) return prev;
      return { ...prev, [key]: !prev[key] };
    });
  };

  if (authLoading) {
    return (
      <AdminShell>
        <div className="flex justify-center py-24">
          <AdminFormSkeleton />
        </div>
      </AdminShell>
    );
  }

  if (!isAuthenticated || !isStoreOwner(user)) {
    return null;
  }

  if (loading) {
    return (
      <AdminShell>
        <div className="flex justify-center py-24">
          <AdminFormSkeleton />
        </div>
      </AdminShell>
    );
  }

  if (!storefront) {
    return (
      <AdminShell>
        <div className="page-shell max-w-xl py-16 text-center">
          <p className="text-foreground/80">Could not load store settings from the database.</p>
          <button
            type="button"
            className="mt-4 rounded-xl bg-button px-4 py-2 font-semibold text-button-text"
            onClick={() => router.reload()}
          >
            Retry
          </button>
        </div>
      </AdminShell>
    );
  }

  return (
    <AdminShell>
      <SEO title="Store settings" noindex />
      <div className="w-full min-w-0 mx-auto max-w-xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8 overflow-x-hidden">
        <header>
          <Link
            href={adminDashboardHref()}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground/50 hover:text-foreground touch-manipulation"
          >
            ← Dashboard
          </Link>
          <h1 className="mt-2 font-display text-2xl sm:text-[1.75rem] font-bold tracking-tight text-foreground">
            Store settings
          </h1>
          <p className="mt-1 text-sm text-foreground/60 leading-relaxed">
            Brand, tax, shipping, payments, WhatsApp, Facebook, Instagram orders, and storefront layout.
          </p>
        </header>

        <form
          onSubmit={handleIdentitySubmit}
          className="space-y-5 rounded-lg border border-foreground/10 bg-contrast p-4 sm:p-5"
        >
          <div>
            <h2 className="text-sm font-semibold text-foreground tracking-tight">Store brand</h2>
            <p className="mt-1 text-sm text-foreground/55">
              Logo, colors, and display name for the storefront — editable anytime.
            </p>
          </div>
          <div>
            <label htmlFor="store-display-name" className="mb-2 block text-sm font-semibold text-foreground">
              Store name
            </label>
            <input
              id="store-display-name"
              type="text"
              maxLength={200}
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="w-full rounded-xl border border-foreground/20 bg-contrast px-4 py-3 text-foreground"
              placeholder="Your store name"
            />
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold text-foreground">Logo</p>
            <label className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-foreground/15 bg-foreground/[0.02] px-4 py-6 cursor-pointer hover:border-foreground/25 touch-manipulation">
              <input
                type="file"
                accept="image/*"
                onChange={uploadLogo}
                disabled={uploadingLogo || savingIdentity}
                className="sr-only"
              />
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt="Store logo"
                  className="h-20 w-auto max-w-[22rem] rounded-lg object-contain border border-foreground/10"
                />
              ) : (
                <span className="text-sm text-foreground/55">
                  {uploadingLogo ? 'Uploading…' : 'Tap to upload a logo'}
                </span>
              )}
            </label>
            {logoUrl ? (
              <button
                type="button"
                className="mt-2 text-xs font-medium text-foreground/55 hover:text-foreground touch-manipulation"
                onClick={() => setLogoUrl('')}
                disabled={savingIdentity}
              >
                Remove logo
              </button>
            ) : null}
          </div>
          {themes.length > 0 ? (
            <div>
              <label htmlFor="store-theme" className="mb-2 block text-sm font-semibold text-foreground">
                Theme
              </label>
              <select
                id="store-theme"
                value={themeId}
                onChange={(e) => {
                  const next = e.target.value;
                  setThemeId(next);
                  const match = themes.find((t) => t.id === next);
                  if (match?.primaryColor) setPrimaryColor(match.primaryColor);
                  if (match?.secondaryColor) setSecondaryColor(match.secondaryColor);
                }}
                className="w-full rounded-xl border border-foreground/20 bg-contrast px-4 py-3 text-foreground"
              >
                {themes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-sm font-semibold text-foreground">
              Primary color
              <input
                type="color"
                className="mt-1.5 h-11 w-full rounded-lg border border-foreground/12 bg-transparent touch-manipulation"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
              />
            </label>
            <label className="text-sm font-semibold text-foreground">
              Secondary color
              <input
                type="color"
                className="mt-1.5 h-11 w-full rounded-lg border border-foreground/12 bg-transparent touch-manipulation"
                value={secondaryColor}
                onChange={(e) => setSecondaryColor(e.target.value)}
              />
            </label>
          </div>
          <div
            className="flex min-w-0 items-center gap-3 rounded-xl border bg-contrast p-4"
            style={{ borderColor: primaryColor }}
          >
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt="" className="h-12 w-auto max-w-[14rem] shrink-0 rounded-lg object-contain" />
            ) : (
              <div className="h-10 w-10 shrink-0 rounded-lg" style={{ backgroundColor: primaryColor }} />
            )}
            <div className="min-w-0">
              <p className="break-words font-semibold text-foreground">{storeName || 'Store'}</p>
              <p className="text-xs text-foreground/50">Storefront preview</p>
            </div>
          </div>
          <button
            type="submit"
            disabled={savingIdentity || uploadingLogo}
            className="w-full rounded-xl bg-button py-3 font-semibold text-button-text hover:bg-button-200 disabled:opacity-50 touch-manipulation"
          >
            {savingIdentity ? 'Saving…' : 'Save branding'}
          </button>
        </form>

        <form
          onSubmit={handleStorefrontSubmit}
          className="space-y-5 rounded-2xl border border-foreground/10 bg-contrast p-6 shadow-sm"
        >
          <div>
            <h2 className="text-xl font-bold text-foreground">Payment methods</h2>
            <p className="mt-1 text-sm text-foreground/65">
              Store checkout options. Card keys are configured per store (or platform default) under Platform →
              Gateways — not here.
            </p>
          </div>

          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={storefront.codEnabled}
              onChange={() => toggle('codEnabled')}
              className="mt-1 h-4 w-4 rounded border-slate-300"
            />
            <span>
              <span className="block text-sm font-semibold text-foreground">Cash on delivery (COD)</span>
              <span className="text-xs text-foreground/60">
                Let customers place orders and pay when the order is delivered.
              </span>
            </span>
          </label>

          <div className="rounded-xl border border-foreground/10 bg-foreground/5 px-4 py-3">
            <p className="text-sm font-semibold text-foreground">Card payment</p>
            <p className="mt-1 text-xs text-foreground/60">
              {storefront.cardEnabled
                ? `Enabled via ${storefront.activePaymentProvider ?? 'configured gateway'}. Customers see card as an option at checkout.`
                : 'Disabled — a platform admin must attach Stripe/Razorpay for this store (or a platform default) under Platform → Gateways.'}
            </p>
            <Link href="/platform" className="mt-2 inline-block text-xs font-semibold text-button hover:underline">
              Open Platform → Gateways
            </Link>
          </div>

          <div className="border-t border-foreground/10 pt-5">
            <h2 className="text-xl font-bold text-foreground">Storefront</h2>
            <p className="mt-1 text-sm text-foreground/65">
              Cropped home (category tiles + promo carousel) and optional help composer.
            </p>
          </div>

          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={storefront.homeDiscoveryEnabled}
              onChange={() => toggle('homeDiscoveryEnabled')}
              className="mt-1 h-4 w-4 rounded border-slate-300"
            />
            <span>
              <span className="block text-sm font-semibold text-foreground">Home discovery layout</span>
              <span className="text-xs text-foreground/60">
                Category image tiles + slideshow carousel instead of the tall brand hero.
              </span>
            </span>
          </label>

          <div className="space-y-3 rounded-xl border border-foreground/10 px-4 py-3">
            <p className="text-sm font-semibold text-foreground">Home sections</p>
            <p className="text-xs text-foreground/60">
              Choose which blocks appear on the storefront home page.
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(
                [
                  ['homeShowCategories', 'Categories'],
                  ['homeShowDeals', "Today's deals"],
                  ['homeShowFeatured', 'Featured products'],
                  ['homeShowBundles', 'Bundles'],
                  ['homeShowRecentlyViewed', 'Recently viewed'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 text-sm text-foreground">
                  <input
                    type="checkbox"
                    checked={storefront[key]}
                    onChange={() => toggle(key)}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  {label}
                </label>
              ))}
            </div>
            <div className={!storefront.homeDiscoveryEnabled ? 'space-y-3' : 'pointer-events-none space-y-3 opacity-50'}>
              <label className="block text-sm font-semibold text-foreground">
                Hero headline
                <input
                  type="text"
                  maxLength={120}
                  value={storefront.homeHeadline}
                  onChange={(e) =>
                    setStorefront({ ...storefront, homeHeadline: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-foreground/20 bg-contrast px-4 py-3 text-foreground"
                  placeholder="Defaults to store name"
                />
              </label>
              <label className="block text-sm font-semibold text-foreground">
                Hero subhead
                <input
                  type="text"
                  maxLength={240}
                  value={storefront.homeSubhead}
                  onChange={(e) =>
                    setStorefront({ ...storefront, homeSubhead: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-foreground/20 bg-contrast px-4 py-3 text-foreground"
                  placeholder="Optional supporting sentence"
                />
              </label>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={storefront.helpComposerOnChatbot}
              onChange={() => toggle('helpComposerOnChatbot')}
              className="mt-1 h-4 w-4 rounded border-slate-300"
            />
            <span>
              <span className="block text-sm font-semibold text-foreground">Storefront chat assistant</span>
              <span className="text-xs text-foreground/60">
                Floating chat icon on the shop. Uses OpenRouter / Hugging Face Qwen when API keys are
                set on the backend (StorefrontAgent). Admin pages have a separate AI assistant.
              </span>
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={storefront.helpComposerEnabled}
              onChange={() => toggle('helpComposerEnabled')}
              className="mt-1 h-4 w-4 rounded border-slate-300"
            />
            <span>
              <span className="block text-sm font-semibold text-foreground">Help composer</span>
              <span className="text-xs text-foreground/60">
                “How can we help?” input with optional camera and voice on selected pages.
              </span>
            </span>
          </label>

          <div className={storefront.helpComposerEnabled ? 'space-y-4' : 'pointer-events-none space-y-4 opacity-50'}>
            <div>
              <label htmlFor="help-headline" className="mb-2 block text-sm font-semibold text-foreground">
                Headline
              </label>
              <input
                id="help-headline"
                type="text"
                maxLength={120}
                value={storefront.helpComposerHeadline}
                onChange={(e) =>
                  setStorefront({ ...storefront, helpComposerHeadline: e.target.value })
                }
                className="w-full rounded-xl border border-foreground/20 bg-contrast px-4 py-3 text-foreground"
              />
            </div>
            <div>
              <label htmlFor="help-placeholder" className="mb-2 block text-sm font-semibold text-foreground">
                Placeholder
              </label>
              <input
                id="help-placeholder"
                type="text"
                maxLength={240}
                value={storefront.helpComposerPlaceholder}
                onChange={(e) =>
                  setStorefront({ ...storefront, helpComposerPlaceholder: e.target.value })
                }
                className="w-full rounded-xl border border-foreground/20 bg-contrast px-4 py-3 text-foreground"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex items-center gap-2 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={storefront.helpComposerCamera}
                  onChange={() => toggle('helpComposerCamera')}
                  className="h-4 w-4 rounded border-slate-300"
                />
                Camera / photo
              </label>
              <label className="flex items-center gap-2 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={storefront.helpComposerMic}
                  onChange={() => toggle('helpComposerMic')}
                  className="h-4 w-4 rounded border-slate-300"
                />
                Voice input
              </label>
            </div>

            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-foreground">Show composer on</legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 min-w-0">
                {(
                  [
                    ['helpComposerOnHome', 'Home'],
                    ['helpComposerOnHelp', 'Help'],
                    ['helpComposerOnContact', 'Contact'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 text-sm text-foreground">
                    <input
                      type="checkbox"
                      checked={storefront[key]}
                      onChange={() => toggle(key)}
                      className="h-4 w-4 rounded border-slate-300"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <div className="space-y-4 rounded-xl border border-foreground/10 px-4 py-4">
            <div>
              <h3 className="text-lg font-bold text-foreground">Footer CTA band</h3>
              <p className="mt-1 text-xs text-foreground/60">
                Teal strip above the footer. Leave text blank to use brand/payment defaults.
              </p>
            </div>
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={storefront.footerCtaEnabled}
                onChange={() => toggle('footerCtaEnabled')}
                className="mt-1 h-4 w-4 rounded border-slate-300"
              />
              <span className="text-sm font-semibold text-foreground">Show CTA band</span>
            </label>
            <div
              className={
                storefront.footerCtaEnabled
                  ? 'space-y-3'
                  : 'pointer-events-none space-y-3 opacity-50'
              }
            >
              <label className="block text-sm font-semibold text-foreground">
                Headline
                <input
                  type="text"
                  maxLength={120}
                  value={storefront.footerCtaHeadline}
                  onChange={(e) =>
                    setStorefront({ ...storefront, footerCtaHeadline: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-foreground/20 bg-contrast px-4 py-3 text-foreground"
                  placeholder="Defaults to The aisle never closes"
                />
              </label>
              <label className="block text-sm font-semibold text-foreground">
                Subhead
                <input
                  type="text"
                  maxLength={240}
                  value={storefront.footerCtaSubhead}
                  onChange={(e) =>
                    setStorefront({ ...storefront, footerCtaSubhead: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-foreground/20 bg-contrast px-4 py-3 text-foreground"
                  placeholder="Same stock the counter rings…"
                />
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-foreground">
                  Button label
                  <input
                    type="text"
                    maxLength={80}
                    value={storefront.footerCtaButtonLabel}
                    onChange={(e) =>
                      setStorefront({ ...storefront, footerCtaButtonLabel: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-foreground/20 bg-contrast px-4 py-3 text-foreground"
                    placeholder="Open the aisle"
                  />
                </label>
                <label className="block text-sm font-semibold text-foreground">
                  Button link
                  <input
                    type="text"
                    maxLength={200}
                    value={storefront.footerCtaButtonHref}
                    onChange={(e) =>
                      setStorefront({ ...storefront, footerCtaButtonHref: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-foreground/20 bg-contrast px-4 py-3 text-foreground"
                    placeholder="/products"
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="space-y-4 rounded-xl border border-foreground/10 px-4 py-4">
            <div>
              <h3 className="text-lg font-bold text-foreground">Footer</h3>
              <p className="mt-1 text-xs text-foreground/60">
                About blurb and which standard links appear in Quick Links / Support / Connect.
              </p>
            </div>
            <label className="block text-sm font-semibold text-foreground">
              About text
              <textarea
                maxLength={400}
                rows={3}
                value={storefront.footerAbout}
                onChange={(e) =>
                  setStorefront({ ...storefront, footerAbout: e.target.value })
                }
                className="mt-1 w-full resize-y rounded-xl border border-foreground/20 bg-contrast px-4 py-3 text-foreground"
                placeholder="Defaults to shelf-behind-the-till line"
              />
            </label>
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-foreground">Show footer links</legend>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(
                  [
                    ['footerShowProducts', 'Products'],
                    ['footerShowAbout', 'About'],
                    ['footerShowCart', 'Shopping cart'],
                    ['footerShowHelp', 'Help Center'],
                    ['footerShowContact', 'Contact Us'],
                    ['footerShowTerms', 'Terms'],
                    ['footerShowPrivacy', 'Privacy'],
                    ['footerShowConnect', 'Connect column'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 text-sm text-foreground">
                    <input
                      type="checkbox"
                      checked={storefront[key]}
                      onChange={() => toggle(key)}
                      className="h-4 w-4 rounded border-slate-300"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <button
            type="submit"
            disabled={savingStorefront}
            className="w-full rounded-xl bg-button py-3 font-semibold text-button-text hover:bg-button-200 disabled:opacity-50"
          >
            {savingStorefront ? 'Saving…' : 'Save payment & storefront'}
          </button>
        </form>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSavingWhatsApp(true);
            try {
              const saved = await storeSettingsService.updateWhatsApp({
                enabled: whatsappEnabled,
                phoneNumberId: whatsappPhoneNumberId,
                businessPhone: whatsappBusinessPhone,
                defaultCountry: whatsappCountry,
                verifyToken: whatsappVerifyToken || undefined,
                accessToken: whatsappAccessToken || undefined,
                appSecret: whatsappAppSecret || undefined,
              });
              setWhatsapp(saved);
              setWhatsappEnabled(saved.enabled);
              setWhatsappVerifyToken('');
              setWhatsappAccessToken('');
              setWhatsappAppSecret('');
              notificationService.success('WhatsApp ordering settings saved');
            } catch (err) {
              notificationService.error(getApiErrorMessage(err, 'Failed to save WhatsApp settings'));
            } finally {
              setSavingWhatsApp(false);
            }
          }}
          className="space-y-5 rounded-2xl border border-foreground/10 bg-contrast p-4 sm:p-6 shadow-sm min-w-0"
        >
          <div>
            <h2 className="inline-flex items-center gap-2 text-xl font-bold text-foreground">
              <MarketplaceLogo id="whatsapp" />
              WhatsApp orders
            </h2>
            <p className="mt-1 text-sm text-foreground/65">
              Customers message the store WhatsApp number, pick products, and place cash-on-delivery orders.
              Uses the same catalog prices and guest checkout as the website. The business number also opens
              WhatsApp from the brand site.
            </p>
          </div>

          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={whatsappEnabled}
              onChange={() => setWhatsappEnabled((v) => !v)}
              className="mt-1 h-4 w-4 rounded border-slate-300"
            />
            <span>
              <span className="block text-sm font-semibold text-foreground">Enable WhatsApp ordering</span>
              <span className="text-xs text-foreground/60">
                Requires Meta Cloud API credentials. COD must stay enabled for chat checkout.
              </span>
            </span>
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 min-w-0">
            <label className={adminLabelClassName}>
              Phone number ID
              <input
                className={`${adminInputClassName} mt-1.5`}
                value={whatsappPhoneNumberId}
                onChange={(e) => setWhatsappPhoneNumberId(e.target.value)}
                autoComplete="off"
              />
            </label>
            <label className={adminLabelClassName}>
              Business WhatsApp number
              <input
                className={`${adminInputClassName} mt-1.5`}
                value={whatsappBusinessPhone}
                onChange={(e) => setWhatsappBusinessPhone(e.target.value)}
                placeholder="+91…"
                autoComplete="off"
              />
            </label>
            <label className={adminLabelClassName}>
              Default country
              <input
                className={`${adminInputClassName} mt-1.5`}
                value={whatsappCountry}
                onChange={(e) => setWhatsappCountry(e.target.value.toUpperCase())}
                maxLength={2}
              />
            </label>
            <label className={adminLabelClassName}>
              Verify token {whatsapp?.verifyTokenSet ? '(saved)' : ''}
              <input
                type="password"
                className={`${adminInputClassName} mt-1.5`}
                value={whatsappVerifyToken}
                onChange={(e) => setWhatsappVerifyToken(e.target.value)}
                placeholder={whatsapp?.verifyTokenSet ? 'Leave blank to keep' : ''}
                autoComplete="new-password"
              />
            </label>
            <label className={adminLabelClassName}>
              Access token {whatsapp?.accessTokenSet ? '(saved)' : ''}
              <input
                type="password"
                className={`${adminInputClassName} mt-1.5`}
                value={whatsappAccessToken}
                onChange={(e) => setWhatsappAccessToken(e.target.value)}
                placeholder={whatsapp?.accessTokenSet ? 'Leave blank to keep' : ''}
                autoComplete="new-password"
              />
            </label>
            <label className={adminLabelClassName}>
              App secret {whatsapp?.appSecretSet ? '(saved)' : ''}
              <input
                type="password"
                className={`${adminInputClassName} mt-1.5`}
                value={whatsappAppSecret}
                onChange={(e) => setWhatsappAppSecret(e.target.value)}
                placeholder={whatsapp?.appSecretSet ? 'Leave blank to keep' : 'Optional in local dev'}
                autoComplete="new-password"
              />
            </label>
          </div>

          <p className="text-xs text-foreground/60 break-all">
            Webhook URL: {getApiBaseUrl().replace(/\/api$/, '')}/api/whatsapp/webhook
          </p>

          <button type="submit" disabled={savingWhatsApp} className={`${adminPrimaryButtonClassName} w-full`}>
            {savingWhatsApp ? 'Saving…' : 'Save WhatsApp settings'}
          </button>

          <div className="border-t border-foreground/10 pt-4 space-y-3">
            <p className="text-sm font-semibold text-foreground">Test chat</p>
            <p className="text-xs text-foreground/60">
              Sends a local message through the same order flow. Enable ordering and save first.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 min-w-0">
              <input
                className={adminInputClassName}
                value={whatsappTestPhone}
                onChange={(e) => setWhatsappTestPhone(e.target.value)}
                placeholder="Customer phone"
              />
              <input
                className={adminInputClassName}
                value={whatsappTestText}
                onChange={(e) => setWhatsappTestText(e.target.value)}
                placeholder="Message"
              />
            </div>
            <button
              type="button"
              disabled={testingWhatsApp}
              className={`${adminSecondaryButtonClassName} w-full sm:w-auto`}
              onClick={async () => {
                setTestingWhatsApp(true);
                try {
                  const result = await storeSettingsService.simulateWhatsApp(
                    whatsappTestPhone,
                    whatsappTestText
                  );
                  setWhatsappTestReplies(result.replies || []);
                } catch (err) {
                  notificationService.error(getApiErrorMessage(err, 'WhatsApp test failed'));
                } finally {
                  setTestingWhatsApp(false);
                }
              }}
            >
              {testingWhatsApp ? 'Sending…' : 'Send test message'}
            </button>
            {whatsappTestReplies.length > 0 ? (
              <div className="rounded-xl border border-foreground/10 bg-foreground/5 px-4 py-3 space-y-2">
                {whatsappTestReplies.map((reply, index) => (
                  <p key={`${index}-${reply.slice(0, 12)}`} className="text-sm text-foreground whitespace-pre-wrap break-words">
                    {reply}
                  </p>
                ))}
              </div>
            ) : null}
          </div>
        </form>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSavingMeta(true);
            try {
              const saved = await storeSettingsService.updateMetaMessaging({
                facebookEnabled,
                instagramEnabled,
                pageId: facebookPageId,
                instagramAccountId,
                pageUsername: facebookPageUsername,
                instagramUsername,
                pageAccessToken: facebookPageAccessToken || undefined,
                verifyToken: facebookVerifyToken || undefined,
                appSecret: facebookAppSecret || undefined,
              });
              setMeta(saved);
              setFacebookEnabled(saved.facebookEnabled);
              setInstagramEnabled(saved.instagramEnabled);
              setFacebookPageId(saved.pageId || '');
              setFacebookPageUsername(saved.pageUsername || '');
              setInstagramAccountId(saved.instagramAccountId || '');
              setInstagramUsername(saved.instagramUsername || '');
              setFacebookPageAccessToken('');
              setFacebookVerifyToken('');
              setFacebookAppSecret('');
              notificationService.success('Facebook and Instagram ordering settings saved');
            } catch (err) {
              notificationService.error(getApiErrorMessage(err, 'Failed to save Facebook / Instagram settings'));
            } finally {
              setSavingMeta(false);
            }
          }}
          className="space-y-5 rounded-2xl border border-foreground/10 bg-contrast p-4 sm:p-6 shadow-sm min-w-0"
        >
          <div>
            <h2 className="inline-flex flex-wrap items-center gap-2 text-xl font-bold text-foreground">
              <MarketplaceLogo id="facebook" />
              <MarketplaceLogo id="instagram" />
              Facebook and Instagram orders
            </h2>
            <p className="mt-1 text-sm text-foreground/65">
              Customers message the Facebook Page or Instagram account, pick products, and place cash-on-delivery orders.
              Uses the same catalog prices and guest checkout as WhatsApp and the website. Page username and Instagram
              username open Messenger and Instagram from the brand site.
            </p>
          </div>

          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={facebookEnabled}
              onChange={() => setFacebookEnabled((v) => !v)}
              className="mt-1 h-4 w-4 rounded border-slate-300"
            />
            <span>
              <span className="block text-sm font-semibold text-foreground">Enable Facebook Messenger ordering</span>
              <span className="text-xs text-foreground/60">
                Requires a Facebook Page linked to the Meta app. COD must stay enabled for chat checkout.
              </span>
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={instagramEnabled}
              onChange={() => setInstagramEnabled((v) => !v)}
              className="mt-1 h-4 w-4 rounded border-slate-300"
            />
            <span>
              <span className="block text-sm font-semibold text-foreground">Enable Instagram ordering</span>
              <span className="text-xs text-foreground/60">
                Requires an Instagram Professional account linked to the same Facebook Page.
              </span>
            </span>
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 min-w-0">
            <label className={adminLabelClassName}>
              Facebook Page ID
              <input
                className={`${adminInputClassName} mt-1.5`}
                value={facebookPageId}
                onChange={(e) => setFacebookPageId(e.target.value)}
                autoComplete="off"
              />
            </label>
            <label className={adminLabelClassName}>
              Facebook Page username
              <input
                className={`${adminInputClassName} mt-1.5`}
                value={facebookPageUsername}
                onChange={(e) => setFacebookPageUsername(e.target.value)}
                placeholder="annviya"
                autoComplete="off"
              />
            </label>
            <label className={adminLabelClassName}>
              Instagram account ID
              <input
                className={`${adminInputClassName} mt-1.5`}
                value={instagramAccountId}
                onChange={(e) => setInstagramAccountId(e.target.value)}
                autoComplete="off"
              />
            </label>
            <label className={adminLabelClassName}>
              Instagram username
              <input
                className={`${adminInputClassName} mt-1.5`}
                value={instagramUsername}
                onChange={(e) => setInstagramUsername(e.target.value)}
                placeholder="annviya"
                autoComplete="off"
              />
            </label>
            <label className={adminLabelClassName}>
              Page access token {meta?.pageAccessTokenSet ? '(saved)' : ''}
              <input
                type="password"
                className={`${adminInputClassName} mt-1.5`}
                value={facebookPageAccessToken}
                onChange={(e) => setFacebookPageAccessToken(e.target.value)}
                placeholder={meta?.pageAccessTokenSet ? 'Leave blank to keep' : ''}
                autoComplete="new-password"
              />
            </label>
            <label className={adminLabelClassName}>
              Verify token {meta?.verifyTokenSet ? '(saved)' : ''}
              <input
                type="password"
                className={`${adminInputClassName} mt-1.5`}
                value={facebookVerifyToken}
                onChange={(e) => setFacebookVerifyToken(e.target.value)}
                placeholder={meta?.verifyTokenSet ? 'Leave blank to keep WhatsApp or saved token' : ''}
                autoComplete="new-password"
              />
            </label>
            <label className={adminLabelClassName}>
              App secret {meta?.appSecretSet ? '(saved)' : ''}
              <input
                type="password"
                className={`${adminInputClassName} mt-1.5`}
                value={facebookAppSecret}
                onChange={(e) => setFacebookAppSecret(e.target.value)}
                placeholder={meta?.appSecretSet ? 'Leave blank to keep' : 'Optional in local dev'}
                autoComplete="new-password"
              />
            </label>
          </div>

          <p className="text-xs text-foreground/60 break-all">
            Webhook URL: {getApiBaseUrl().replace(/\/api$/, '')}/api/meta/webhook
          </p>

          <button type="submit" disabled={savingMeta} className={`${adminPrimaryButtonClassName} w-full`}>
            {savingMeta ? 'Saving…' : 'Save Facebook and Instagram settings'}
          </button>

          <div className="border-t border-foreground/10 pt-4 space-y-3">
            <p className="text-sm font-semibold text-foreground">Test chat</p>
            <p className="text-xs text-foreground/60">
              Sends a local Messenger or Instagram message through the same order flow. Enable ordering and save first.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 min-w-0">
              <select
                className={adminSelectClassName}
                value={metaTestChannel}
                onChange={(e) => setMetaTestChannel(e.target.value === 'instagram' ? 'instagram' : 'messenger')}
              >
                <option value="messenger">Facebook Messenger</option>
                <option value="instagram">Instagram</option>
              </select>
              <input
                className={adminInputClassName}
                value={metaTestFrom}
                onChange={(e) => setMetaTestFrom(e.target.value)}
                placeholder="Test sender ID"
              />
              <input
                className={`${adminInputClassName} sm:col-span-2`}
                value={metaTestText}
                onChange={(e) => setMetaTestText(e.target.value)}
                placeholder="Message"
              />
            </div>
            <button
              type="button"
              disabled={testingMeta}
              className={`${adminSecondaryButtonClassName} w-full sm:w-auto`}
              onClick={async () => {
                setTestingMeta(true);
                try {
                  const result = await storeSettingsService.simulateMeta(
                    metaTestChannel,
                    metaTestFrom,
                    metaTestText
                  );
                  setMetaTestReplies(result.replies || []);
                } catch (err) {
                  notificationService.error(getApiErrorMessage(err, 'Facebook / Instagram test failed'));
                } finally {
                  setTestingMeta(false);
                }
              }}
            >
              {testingMeta ? 'Sending…' : 'Send test message'}
            </button>
            {metaTestReplies.length > 0 ? (
              <div className="rounded-xl border border-foreground/10 bg-foreground/5 px-4 py-3 space-y-2">
                {metaTestReplies.map((reply, index) => (
                  <p key={`${index}-${reply.slice(0, 12)}`} className="text-sm text-foreground whitespace-pre-wrap break-words">
                    {reply}
                  </p>
                ))}
              </div>
            ) : null}
          </div>
        </form>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSavingMarketplaces(true);
            try {
              const saved = await storeSettingsService.updateMarketplaces({
                amazonUrl: amazonShopUrl,
                flipkartUrl: flipkartShopUrl,
                zeptoUrl: zeptoShopUrl,
                meeshoUrl: meeshoShopUrl,
              });
              const hrefFor = (id: string) => {
                const shop = saved.shops.find((item) => item.id === id);
                return shop?.customUrl ? shop.href : '';
              };
              setAmazonShopUrl(hrefFor('amazon'));
              setFlipkartShopUrl(hrefFor('flipkart'));
              setZeptoShopUrl(hrefFor('zepto'));
              setMeeshoShopUrl(hrefFor('meesho'));
              notificationService.success('Marketplace shop links saved');
            } catch (err) {
              notificationService.error(getApiErrorMessage(err, 'Failed to save marketplace shop links'));
            } finally {
              setSavingMarketplaces(false);
            }
          }}
          className="space-y-5 rounded-2xl border border-foreground/10 bg-contrast p-4 sm:p-6 shadow-sm min-w-0"
        >
          <div>
            <h2 className="text-xl font-bold text-foreground">Marketplace shops</h2>
            <p className="mt-1 text-sm text-foreground/65">
              Paste the official Amazon, Flipkart, Zepto, or Meesho store or product URL. Leave a field blank to
              keep the Annviya search link on the brand site.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 min-w-0">
            <label className={adminLabelClassName}>
              <span className="inline-flex items-center gap-2">
                <MarketplaceLogo id="amazon" />
                Amazon shop URL
              </span>
              <input
                className={`${adminInputClassName} mt-1.5`}
                value={amazonShopUrl}
                onChange={(e) => setAmazonShopUrl(e.target.value)}
                placeholder="https://www.amazon.in/..."
                autoComplete="off"
              />
            </label>
            <label className={adminLabelClassName}>
              <span className="inline-flex items-center gap-2">
                <MarketplaceLogo id="flipkart" />
                Flipkart shop URL
              </span>
              <input
                className={`${adminInputClassName} mt-1.5`}
                value={flipkartShopUrl}
                onChange={(e) => setFlipkartShopUrl(e.target.value)}
                placeholder="https://www.flipkart.com/..."
                autoComplete="off"
              />
            </label>
            <label className={adminLabelClassName}>
              <span className="inline-flex items-center gap-2">
                <MarketplaceLogo id="zepto" />
                Zepto shop URL
              </span>
              <input
                className={`${adminInputClassName} mt-1.5`}
                value={zeptoShopUrl}
                onChange={(e) => setZeptoShopUrl(e.target.value)}
                placeholder="https://www.zeptonow.com/..."
                autoComplete="off"
              />
            </label>
            <label className={adminLabelClassName}>
              <span className="inline-flex items-center gap-2">
                <MarketplaceLogo id="meesho" />
                Meesho shop URL
              </span>
              <input
                className={`${adminInputClassName} mt-1.5`}
                value={meeshoShopUrl}
                onChange={(e) => setMeeshoShopUrl(e.target.value)}
                placeholder="https://www.meesho.com/..."
                autoComplete="off"
              />
            </label>
          </div>
          <button type="submit" disabled={savingMarketplaces} className={`${adminPrimaryButtonClassName} w-full`}>
            {savingMarketplaces ? 'Saving…' : 'Save marketplace shops'}
          </button>
        </form>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (currencyEnabled.length === 0) {
              notificationService.error('Enable at least one currency');
              return;
            }
            setSavingCurrency(true);
            try {
              const saved = await storeSettingsService.updateCurrency(
                [currencyDefault],
                currencyDefault
              );
              const enabled = parseCurrencyRegions(saved.enabledRegions);
              setCurrencyEnabled(enabled);
              setCurrencyDefault(
                isCurrencyRegion(saved.defaultRegion) ? saved.defaultRegion : enabled[0] ?? 'IND'
              );
              await refreshStoreCurrency();
              notificationService.success('Currency settings updated');
            } catch {
              notificationService.error('Failed to save currency settings');
            } finally {
              setSavingCurrency(false);
            }
          }}
          className="space-y-5 rounded-2xl border border-foreground/10 bg-contrast p-6 shadow-sm"
        >
          <div>
            <h2 className="text-xl font-bold text-foreground">Currency</h2>
            <p className="mt-1 text-sm text-foreground/65">
              Set the storefront currency. Shoppers cannot change it.
            </p>
          </div>
          <StoreCurrencySettingsFields
            enabledRegions={currencyEnabled}
            defaultRegion={currencyDefault}
            onEnabledChange={setCurrencyEnabled}
            onDefaultChange={setCurrencyDefault}
            disabled={savingCurrency}
          />
          <button
            type="submit"
            disabled={savingCurrency}
            className="w-full rounded-xl bg-button py-3 font-semibold text-button-text hover:bg-button-200 disabled:opacity-50"
          >
            {savingCurrency ? 'Saving…' : 'Save currency'}
          </button>
        </form>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-foreground/10 bg-contrast p-6 shadow-sm"
        >
          <div>
            <h2 className="text-xl font-bold text-foreground">Tax & shipping</h2>
            <p className="mt-1 text-sm text-foreground/65">
              Used at cart and checkout. US addresses use standard shipping; other countries use
              international.
            </p>
          </div>

          <div>
            <label htmlFor="sales-tax-percent" className="mb-2 block text-sm font-semibold text-foreground">
              Sales tax (%)
            </label>
            <input
              id="sales-tax-percent"
              type="number"
              min={0}
              max={100}
              step={0.01}
              value={taxPercent}
              onChange={(e) => setTaxPercent(e.target.value)}
              className="w-full rounded-xl border border-foreground/20 bg-contrast px-4 py-3 text-foreground"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="shipping-standard" className="mb-2 block text-sm font-semibold text-foreground">
                US standard shipping ({code})
              </label>
              <input
                id="shipping-standard"
                type="number"
                min={0}
                step={0.01}
                value={shippingStandard}
                onChange={(e) => setShippingStandard(e.target.value)}
                className="w-full rounded-xl border border-foreground/20 bg-contrast px-4 py-3 text-foreground"
              />
            </div>
            <div>
              <label
                htmlFor="shipping-international"
                className="mb-2 block text-sm font-semibold text-foreground"
              >
                International shipping ({code})
              </label>
              <input
                id="shipping-international"
                type="number"
                min={0}
                step={0.01}
                value={shippingInternational}
                onChange={(e) => setShippingInternational(e.target.value)}
                className="w-full rounded-xl border border-foreground/20 bg-contrast px-4 py-3 text-foreground"
              />
            </div>
          </div>

          <div>
            <label htmlFor="free-ship-threshold" className="mb-2 block text-sm font-semibold text-foreground">
              Free shipping at cart subtotal ({code})
            </label>
            <input
              id="free-ship-threshold"
              type="number"
              min={0}
              step={0.01}
              value={freeShipThreshold}
              onChange={(e) => setFreeShipThreshold(e.target.value)}
              className="w-full rounded-xl border border-foreground/20 bg-contrast px-4 py-3 text-foreground"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-button py-3 font-semibold text-button-text hover:bg-button-200 disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save tax & shipping'}
          </button>
        </form>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!social) return;
            setSavingSocial(true);
            try {
              if (googleOverrideId.trim() && social.googleEntitled) {
                await socialAuthService.upsertTenantConfig({
                  provider: 'google',
                  clientId: googleOverrideId.trim(),
                  clientSecret: googleOverrideSecret.trim() || undefined,
                  isActive: true,
                });
                setGoogleOverrideSecret('');
              }
              if (appleOverrideId.trim() && social.appleEntitled) {
                await socialAuthService.upsertTenantConfig({
                  provider: 'apple',
                  clientId: appleOverrideId.trim(),
                  isActive: true,
                });
              }
              const saved = await socialAuthService.updateStoreFlags({
                googleEnabled: social.googleEnabled,
                appleEnabled: social.appleEnabled,
              });
              setSocial(saved);
              setGoogleOverrideId(saved.tenantGoogle?.clientId || googleOverrideId);
              setAppleOverrideId(saved.tenantApple?.clientId || appleOverrideId);
              notificationService.success('Customer sign-in settings saved');
            } catch (err) {
              notificationService.error(getApiErrorMessage(err, 'Failed to save social sign-in'));
            } finally {
              setSavingSocial(false);
            }
          }}
          className="space-y-5 rounded-2xl border border-foreground/10 bg-contrast p-6 shadow-sm"
        >
          <div>
            <h2 className="text-xl font-bold text-foreground">Customer sign-in</h2>
            <p className="mt-1 text-sm text-foreground/65">
              Google and Apple on login/register. Requires plan entitlement; uses platform Client IDs unless
              you override below.
            </p>
          </div>

          {!social ? (
            <p className="text-sm text-foreground/60">Social auth settings unavailable.</p>
          ) : (
            <>
              <div className="space-y-3">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={social.googleEnabled}
                    disabled={!social.googleEntitled}
                    onChange={() =>
                      setSocial((s) => (s ? { ...s, googleEnabled: !s.googleEnabled } : s))
                    }
                    className="mt-1 h-4 w-4 rounded border-slate-300"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-foreground">Google sign-in</span>
                    <span className="text-xs text-foreground/60">
                      {!social.googleEntitled
                        ? 'Not on your plan — upgrade in Billing.'
                        : !(social.effectiveGoogleClientId || googleOverrideId.trim())
                          ? 'Add a Client ID override below, or ask platform to configure Google.'
                          : social.platformGoogleConfigured && !social.tenantGoogle && !googleOverrideId.trim()
                            ? 'Using platform Client ID.'
                            : 'Ready to show on the storefront when saved.'}
                    </span>
                  </span>
                </label>
                {!social.googleEntitled ? (
                  <Link href="/admin/billing" className="text-xs font-semibold text-button hover:underline">
                    Upgrade plan for Google sign-in
                  </Link>
                ) : null}

                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={social.appleEnabled}
                    disabled={!social.appleEntitled}
                    onChange={() =>
                      setSocial((s) => (s ? { ...s, appleEnabled: !s.appleEnabled } : s))
                    }
                    className="mt-1 h-4 w-4 rounded border-slate-300"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-foreground">Apple sign-in</span>
                    <span className="text-xs text-foreground/60">
                      {!social.appleEntitled
                        ? 'Pro plan or apple-signin add-on required.'
                        : !(social.effectiveAppleClientId || appleOverrideId.trim())
                          ? 'Add a Services ID override below, or ask platform to configure Apple.'
                          : 'Ready to show on the storefront when saved.'}
                    </span>
                  </span>
                </label>
                {!social.appleEntitled ? (
                  <Link href="/admin/billing" className="text-xs font-semibold text-button hover:underline">
                    Upgrade or add Apple Sign-In
                  </Link>
                ) : null}
              </div>

              {social.googleEntitled ? (
                <div className="rounded-xl border border-foreground/10 bg-foreground/5 px-4 py-3 space-y-2">
                  <p className="text-sm font-semibold text-foreground">Optional Google override</p>
                  <input
                    className="w-full rounded-xl border border-foreground/20 bg-contrast px-3 py-2 text-sm"
                    placeholder="Your Google Client ID"
                    value={googleOverrideId}
                    onChange={(e) => setGoogleOverrideId(e.target.value)}
                    autoComplete="off"
                  />
                  <input
                    type="password"
                    className="w-full rounded-xl border border-foreground/20 bg-contrast px-3 py-2 text-sm"
                    placeholder="Client secret (optional)"
                    value={googleOverrideSecret}
                    onChange={(e) => setGoogleOverrideSecret(e.target.value)}
                    autoComplete="new-password"
                  />
                </div>
              ) : null}

              {social.appleEntitled ? (
                <div className="rounded-xl border border-foreground/10 bg-foreground/5 px-4 py-3 space-y-2">
                  <p className="text-sm font-semibold text-foreground">Optional Apple override</p>
                  <input
                    className="w-full rounded-xl border border-foreground/20 bg-contrast px-3 py-2 text-sm"
                    placeholder="Your Apple Services ID"
                    value={appleOverrideId}
                    onChange={(e) => setAppleOverrideId(e.target.value)}
                    autoComplete="off"
                  />
                </div>
              ) : null}

              <button
                type="submit"
                disabled={savingSocial}
                className="w-full rounded-xl bg-button py-3 font-semibold text-button-text hover:bg-button-200 disabled:opacity-50 touch-manipulation"
              >
                {savingSocial ? 'Saving…' : 'Save customer sign-in'}
              </button>
            </>
          )}
        </form>
      </div>
    </AdminShell>
  );
}
