import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import Script from 'next/script';
import { SEO } from '@/components/SEO';
import { AdminFormSkeleton } from '@/components/skeletons/AppSkeletons';
import { OnboardingShell } from '@/components/admin/OnboardingShell';
import {
  OnboardingBack,
  OnboardingPrimary,
  OnboardingStepFrame,
  fieldClass,
  labelClass,
} from '@/components/admin/OnboardingStep';
import { StatusPill } from '@/components/admin/ui';
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Globe,
  LucideIcon,
  Palette,
  Rocket,
  Store,
} from '@/components/platform/icons';
import { useAuth } from '@/context/AuthContext';
import { notificationService } from '@/services/notificationService';
import { imageService } from '@/services/imageService';
import {
  OnboardingProgress,
  StoreDomain,
  ThemeOption,
  platformService,
} from '@/services/platformService';
import { PlatformPlan, billingService } from '@/services/billingService';
import { getApiErrorMessage } from '@/lib/apiError';
import { getImpersonation } from '@/lib/tenantAdminSession';
import { canAccessOnboarding } from '@/lib/roleRouting';
import { getAuthSurface } from '@/lib/authSurface';
import { StoreCurrencySettingsFields } from '@/components/admin/StoreCurrencySettingsFields';
import { storeSettingsService } from '@/services/storeSettingsService';
import {
  CURRENCY_REGIONS,
  isCurrencyRegion,
  parseCurrencyRegions,
  type CurrencyRegion,
} from '@/lib/currency';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

type StepId = 'store' | 'plan' | 'business' | 'branding' | 'domains' | 'publish';

const STEPS: {
  id: StepId;
  label: string;
  icon: LucideIcon;
  title: string;
  description: string;
}[] = [
  {
    id: 'store',
    label: 'Store',
    icon: Store,
    title: 'Name your store',
    description: 'This creates your workspace and the free subdomain shoppers will use first.',
  },
  {
    id: 'plan',
    label: 'Plan',
    icon: CreditCard,
    title: 'Pick a plan',
    description: 'Unlock setup. Starter from ₹5,999/mo; plans charge through the platform gateway.',
  },
  {
    id: 'business',
    label: 'Business',
    icon: Building2,
    title: 'About your business',
    description: 'A short profile helps Tillwise tailor defaults. You can change this later.',
  },
  {
    id: 'branding',
    label: 'Branding',
    icon: Palette,
    title: 'Make it yours',
    description: 'Logo, colors, theme, and which currencies shoppers can switch to.',
  },
  {
    id: 'domains',
    label: 'Domains',
    icon: Globe,
    title: 'Connect a domain',
    description: 'Your platform subdomain works now. Add a custom hostname when you are ready.',
  },
  {
    id: 'publish',
    label: 'Publish',
    icon: Rocket,
    title: 'Go live',
    description: 'Review once, publish, then manage products and orders from admin.',
  },
];

function stepFromProgress(p: OnboardingProgress | null, hasStore: boolean): StepId {
  if (!hasStore) return 'store';
  if (p?.requiresPlan || !p?.subscriptionActive) return 'plan';
  switch (p?.step) {
    case 'AccountCreated':
      return 'store';
    case 'StoreCreated':
      return 'plan';
    case 'PlanSelected':
      return 'business';
    case 'BusinessCompleted':
      return 'branding';
    case 'BrandingConfigured':
    case 'ReadyToPublish':
      return 'domains';
    case 'Published':
      return 'publish';
    default:
      return p?.subscriptionActive ? 'business' : 'plan';
  }
}

export default function OnboardingPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [progress, setProgress] = useState<OnboardingProgress | null>(null);
  const [themes, setThemes] = useState<ThemeOption[]>([]);
  const [domains, setDomains] = useState<StoreDomain[]>([]);
  const [activeStep, setActiveStep] = useState<StepId>('store');
  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [storeName, setStoreName] = useState('');
  const [storeSlug, setStoreSlug] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#DC2626');
  const [secondaryColor, setSecondaryColor] = useState('#5A5D68');
  const [themeId, setThemeId] = useState('default');
  const [currencyEnabled, setCurrencyEnabled] = useState<CurrencyRegion[]>(['IND']);
  const [currencyDefault, setCurrencyDefault] = useState<CurrencyRegion>('IND');
  const [domainHost, setDomainHost] = useState('');
  const [plans, setPlans] = useState<PlatformPlan[]>([]);
  const [publishableKey, setPublishableKey] = useState<string | undefined>();
  const [planBusy, setPlanBusy] = useState<string | null>(null);

  const applyProgress = (p: OnboardingProgress) => {
    setProgress(p);
    setBusinessName(p.businessName || '');
    setStoreName(p.storeName || '');
    setStoreSlug(p.storeSlug || '');
    setLogoUrl(p.logoUrl || '');
    setPrimaryColor(p.primaryColor || '#DC2626');
    setSecondaryColor(p.secondaryColor || '#5A5D68');
    setThemeId(p.themeId || 'default');
  };

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      router.replace('/login?redirect=' + encodeURIComponent(router.asPath || '/onboarding'));
      return;
    }

    if (!canAccessOnboarding(user) && !getImpersonation()) {
      router.replace('/');
      return;
    }

    // Platform-surface sessions stay on platform; store sessions (and impersonation) can onboard.
    if (getAuthSurface() === 'platform' && !getImpersonation()) {
      router.replace('/platform');
      return;
    }

    Promise.all([
      platformService.getProgress(),
      platformService.listThemes(),
      platformService.listDomains().catch(() => [] as StoreDomain[]),
      billingService.listPublicPlans().catch(() => [] as PlatformPlan[]),
      billingService.getCurrent().catch(() => null),
      storeSettingsService.getCurrency().catch(() => null),
    ])
      .then(([p, t, d, planList, billing, currency]) => {
        applyProgress(p);
        setThemes(t);
        setDomains(d);
        setPlans(planList.filter((x) => x.isActive));
        setPublishableKey(billing?.publishableKey);
        if (currency) {
          const enabled = parseCurrencyRegions(currency.enabledRegions);
          setCurrencyEnabled(enabled);
          setCurrencyDefault(
            isCurrencyRegion(currency.defaultRegion) ? currency.defaultRegion : enabled[0] ?? 'IND'
          );
        }
        setActiveStep(stepFromProgress(p, Boolean(p.storeId)));
      })
      .catch(() => notificationService.error('Failed to load onboarding'))
      .finally(() => setLoading(false));
  }, [authLoading, isAuthenticated, router, user]);

  useEffect(() => {
    if (!router.isReady) return;
    if (router.query.paid !== '1') return;
    notificationService.success('Payment received — unlocking setup');
    refresh()
      .then((p) => setActiveStep(stepFromProgress(p, Boolean(p.storeId))))
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady, router.query.paid]);

  const refresh = async () => {
    const [p, d] = await Promise.all([
      platformService.getProgress(),
      platformService.listDomains().catch(() => [] as StoreDomain[]),
    ]);
    applyProgress(p);
    setDomains(d);
    return p;
  };

  const hasStore = Boolean(progress?.storeId);
  const stepIndex = STEPS.findIndex((s) => s.id === activeStep);

  const subdomainHint = useMemo(() => {
    const slug = storeSlug.trim() || progress?.storeSlug || 'your-store';
    return `${slug}.localhost`;
  }, [storeSlug, progress?.storeSlug]);

  const startStore = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const p = await platformService.startStore({ businessName, storeName, storeSlug });
      applyProgress(p);
      await refresh();
      setActiveStep('plan');
      notificationService.success('Store provisioned — choose a plan to continue');
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Could not create store'));
    } finally {
      setSaving(false);
    }
  };

  const saveBusiness = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      applyProgress(
        await platformService.updateBusiness({
          businessName,
          businessType: businessType || undefined,
        })
      );
      setActiveStep('branding');
      notificationService.success('Business details saved');
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Could not save business'));
    } finally {
      setSaving(false);
    }
  };

  const uploadLogo = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingLogo(true);
    try {
      const url = await imageService.uploadImage(file);
      setLogoUrl(url);
      notificationService.success('Logo uploaded');
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Logo upload failed'));
    } finally {
      setUploadingLogo(false);
    }
  };

  const saveBranding = async (e: FormEvent) => {
    e.preventDefault();
    if (currencyEnabled.length === 0) {
      notificationService.error('Enable at least one currency for your storefront');
      return;
    }
    setSaving(true);
    try {
      await storeSettingsService.updateCurrency([currencyDefault], currencyDefault);
      applyProgress(
        await platformService.updateBranding({
          logoUrl: logoUrl || undefined,
          primaryColor,
          secondaryColor,
          themeId,
        })
      );
      setActiveStep('domains');
      notificationService.success('Branding & currencies saved');
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Could not save branding'));
    } finally {
      setSaving(false);
    }
  };

  const addDomain = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await platformService.addDomain(domainHost.trim());
      setDomainHost('');
      await refresh();
      notificationService.success('Domain added — complete DNS TXT verification');
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Could not add domain'));
    } finally {
      setSaving(false);
    }
  };

  const publish = async () => {
    setSaving(true);
    try {
      const published = await platformService.publish();
      applyProgress(published);
      setActiveStep('publish');
      notificationService.success('Store published — opening admin');
      await router.push('/admin');
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Could not publish'));
    } finally {
      setSaving(false);
    }
  };

  const selectPlan = async (planId: string) => {
    setPlanBusy(planId);
    try {
      const checkout = await billingService.checkout({
        kind: 'Plan',
        referenceId: planId,
        billingInterval: 'monthly',
        returnPath: '/onboarding',
      });
      if (checkout.provider === 'none' || checkout.amount <= 0) {
        notificationService.success('Plan activated');
        const p = await refresh();
        setActiveStep(stepFromProgress(p, Boolean(p.storeId)));
        return;
      }
      if (checkout.provider === 'razorpay' && checkout.providerOrderId) {
        const keyId = checkout.publishableKey || publishableKey;
        if (!keyId || !window.Razorpay) {
          notificationService.error('Razorpay is not ready. Ask platform admin to configure Gateways.');
          return;
        }
        const rzp = new window.Razorpay({
          key: keyId,
          amount: Math.round(checkout.amount * 100),
          currency: checkout.currency || 'INR',
          name: 'Tillwise',
          description: 'Store subscription',
          order_id: checkout.providerOrderId,
          handler: async (response: {
            razorpay_payment_id: string;
            razorpay_order_id?: string;
            razorpay_signature?: string;
          }) => {
            try {
              await billingService.confirmRazorpay({
                invoiceId: checkout.invoiceId,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpayOrderId: response.razorpay_order_id,
                razorpaySignature: response.razorpay_signature,
              });
              notificationService.success('Payment confirmed — continue setup');
              const p = await refresh();
              setActiveStep(stepFromProgress(p, Boolean(p.storeId)));
            } catch (err) {
              notificationService.error(getApiErrorMessage(err, 'Could not confirm payment'));
            }
          },
        });
        rzp.open();
        return;
      }
      if (checkout.checkoutUrl) {
        window.location.href = checkout.checkoutUrl;
        return;
      }
      notificationService.error('Checkout could not start');
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Could not start plan checkout'));
    } finally {
      setPlanBusy(null);
    }
  };

  if (authLoading || loading) {
    return (
      <OnboardingShell progressPct={0} stepLabel="Loading">
        <div className="flex justify-center py-24">
          <AdminFormSkeleton />
        </div>
      </OnboardingShell>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const planActive = Boolean(progress?.subscriptionActive);
  const stepLocked = (id: string) => {
    if (id === 'store') return false;
    if (!hasStore) return true;
    if (id === 'plan') return false;
    return !planActive;
  };

  const published = progress?.step === 'Published';
  const visualIndex = published ? STEPS.length - 1 : Math.max(0, stepIndex);
  const progressPct = published
    ? 100
    : Math.round(((visualIndex + (hasStore ? 0.35 : 0)) / STEPS.length) * 100);
  const meta = STEPS[Math.max(0, STEPS.findIndex((s) => s.id === activeStep))] || STEPS[0];

  const goBack = () => {
    if (stepIndex <= 0) return;
    const prev = STEPS[stepIndex - 1];
    if (prev && !stepLocked(prev.id)) setActiveStep(prev.id);
  };

  const goNext = (id: StepId) => setActiveStep(id);

  return (
    <OnboardingShell progressPct={progressPct} stepLabel={meta.label}>
      <SEO title="Store onboarding - Tillwise" noindex nofollow />
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      <OnboardingStepFrame
        steps={STEPS}
        activeIndex={Math.max(0, STEPS.findIndex((s) => s.id === activeStep))}
        locked={stepLocked}
        onSelect={(id) => setActiveStep(id as StepId)}
        title={
          published && activeStep === 'publish'
            ? 'Your store is live'
            : meta.title
        }
        description={
          published && activeStep === 'publish'
            ? 'Setup is complete. Jump into admin to add products, or open the storefront.'
            : meta.description
        }
        footer={
          activeStep === 'store' && !hasStore ? (
            <>
              <span className="text-xs text-foreground/40">One store per account</span>
              <OnboardingPrimary type="submit" form="onboard-store" disabled={saving}>
                {saving ? 'Creating…' : 'Create store'}
              </OnboardingPrimary>
            </>
          ) : activeStep === 'store' && hasStore ? (
            <>
              <span />
              <OnboardingPrimary onClick={() => goNext(planActive ? 'business' : 'plan')}>
                Continue
              </OnboardingPrimary>
            </>
          ) : activeStep === 'plan' ? (
            <>
              <OnboardingBack onClick={goBack} />
              {planActive ? (
                <OnboardingPrimary onClick={() => goNext('business')}>Continue</OnboardingPrimary>
              ) : (
                <span className="text-xs text-foreground/45">Select a plan to continue</span>
              )}
            </>
          ) : activeStep === 'business' ? (
            <>
              <OnboardingBack onClick={goBack} />
              <OnboardingPrimary type="submit" form="onboard-business" disabled={saving}>
                {saving ? 'Saving…' : 'Continue'}
              </OnboardingPrimary>
            </>
          ) : activeStep === 'branding' ? (
            <>
              <OnboardingBack onClick={goBack} />
              <OnboardingPrimary type="submit" form="onboard-branding" disabled={saving || uploadingLogo}>
                {saving ? 'Saving…' : 'Continue'}
              </OnboardingPrimary>
            </>
          ) : activeStep === 'domains' ? (
            <>
              <OnboardingBack onClick={goBack} />
              <OnboardingPrimary onClick={() => goNext('publish')}>Continue</OnboardingPrimary>
            </>
          ) : activeStep === 'publish' ? (
            <>
              <OnboardingBack onClick={goBack} disabled={published} />
              {published ? (
                <OnboardingPrimary onClick={() => router.push('/admin')}>Open admin</OnboardingPrimary>
              ) : (
                <OnboardingPrimary onClick={publish} disabled={saving}>
                  {saving ? 'Publishing…' : 'Publish store'}
                </OnboardingPrimary>
              )}
            </>
          ) : null
        }
      >
        {activeStep === 'store' && !hasStore ? (
          <form id="onboard-store" onSubmit={startStore} className="space-y-4">
            <div>
              <label className={labelClass} htmlFor="ob-business">
                Business name
              </label>
              <input
                id="ob-business"
                className={fieldClass}
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                required
                autoFocus
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="ob-store">
                Store display name
              </label>
              <input
                id="ob-store"
                className={fieldClass}
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="ob-slug">
                Store slug
              </label>
              <input
                id="ob-slug"
                className={fieldClass}
                value={storeSlug}
                onChange={(e) => setStoreSlug(e.target.value.toLowerCase())}
                required
                pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                minLength={3}
                maxLength={40}
                placeholder="my-shop"
              />
              <p className="mt-2 text-xs text-foreground/50">
                Your store opens at{' '}
                <span className="font-medium text-foreground/80">{subdomainHint}</span>
              </p>
            </div>
          </form>
        ) : null}

        {hasStore && activeStep === 'store' ? (
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/8 p-5 flex gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground break-words">{progress?.storeName}</p>
              <p className="mt-1 text-sm text-foreground/60">
                Slug <code className="text-foreground/80">{progress?.storeSlug}</code> is ready.
              </p>
            </div>
          </div>
        ) : null}

        {hasStore && activeStep === 'plan' ? (
          <div className="space-y-3">
            {planActive ? (
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-4 py-3 flex flex-wrap items-center gap-2 text-sm">
                <StatusPill status="Active" />
                <span className="font-medium text-foreground">
                  {progress?.planName || progress?.planId}
                </span>
                {progress?.subscriptionStatus ? (
                  <span className="text-foreground/50">{progress.subscriptionStatus}</span>
                ) : null}
              </div>
            ) : null}
            <div className="space-y-2.5">
              {plans.map((p) => {
                const current = planActive && progress?.planId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={planBusy !== null || current}
                    onClick={() => selectPlan(p.id)}
                    className={`w-full text-left rounded-xl border p-4 touch-manipulation transition-colors disabled:opacity-60 ${
                      current
                        ? 'border-button bg-button/5'
                        : 'border-foreground/10 bg-contrast hover:border-foreground/25'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold text-foreground">{p.name}</p>
                        <p className="mt-1 text-sm text-foreground/55 leading-relaxed break-words">
                          {p.description}
                        </p>
                      </div>
                      <p className="shrink-0 tabular-nums text-right">
                        <span className="font-display text-lg font-bold text-foreground">
                          {p.monthlyPrice <= 0 ? 'Free' : `${p.currency} ${p.monthlyPrice}`}
                        </span>
                        {p.monthlyPrice > 0 ? (
                          <span className="block text-[11px] text-foreground/45">/ month</span>
                        ) : null}
                      </p>
                    </div>
                    <p className="mt-3 text-xs font-semibold text-button">
                      {current
                        ? 'Current plan'
                        : p.monthlyPrice <= 0
                          ? planBusy === p.id
                            ? 'Activating…'
                            : 'Activate free →'
                          : planBusy === p.id
                            ? 'Starting checkout…'
                            : 'Select & pay →'}
                    </p>
                  </button>
                );
              })}
            </div>
            {plans.length === 0 ? (
              <p className="text-sm text-foreground/55">
                No plans are published yet. Ask a platform admin to add one.
              </p>
            ) : null}
          </div>
        ) : null}

        {hasStore && activeStep === 'business' ? (
          <form id="onboard-business" onSubmit={saveBusiness} className="space-y-4">
            <div>
              <label className={labelClass} htmlFor="ob-biz-name">
                Business name
              </label>
              <input
                id="ob-biz-name"
                className={fieldClass}
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="ob-biz-type">
                Business type
              </label>
              <select
                id="ob-biz-type"
                className={fieldClass}
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
              >
                <option value="">Select type</option>
                <option value="retail">Retail</option>
                <option value="sportswear">Sportswear</option>
                <option value="apparel">Apparel</option>
                <option value="electronics">Electronics</option>
                <option value="other">Other</option>
              </select>
            </div>
          </form>
        ) : null}

        {hasStore && activeStep === 'branding' ? (
          <form id="onboard-branding" onSubmit={saveBranding} className="space-y-5">
            <div>
              <label className={labelClass} htmlFor="ob-theme">
                Theme
              </label>
              <select
                id="ob-theme"
                className={fieldClass}
                value={themeId}
                onChange={(e) => {
                  const id = e.target.value;
                  setThemeId(id);
                  const theme = themes.find((t) => t.id === id);
                  if (theme) {
                    setPrimaryColor(theme.primaryColor);
                    setSecondaryColor(theme.secondaryColor);
                  }
                }}
              >
                {themes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Logo</label>
              <label className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-foreground/15 bg-contrast/60 px-4 py-6 cursor-pointer hover:border-foreground/25 touch-manipulation">
                <input
                  type="file"
                  accept="image/*"
                  onChange={uploadLogo}
                  disabled={uploadingLogo}
                  className="sr-only"
                />
                {logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={logoUrl}
                    alt="Logo preview"
                    className="h-16 w-auto max-w-[16rem] rounded-lg object-contain border border-foreground/10"
                  />
                ) : (
                  <span className="text-sm text-foreground/55">
                    {uploadingLogo ? 'Uploading…' : 'Tap to upload a logo'}
                  </span>
                )}
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm font-medium text-foreground">
                Primary
                <input
                  type="color"
                  className="mt-1.5 h-11 w-full rounded-lg border border-foreground/12 bg-transparent"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                />
              </label>
              <label className="text-sm font-medium text-foreground">
                Secondary
                <input
                  type="color"
                  className="mt-1.5 h-11 w-full rounded-lg border border-foreground/12 bg-transparent"
                  value={secondaryColor}
                  onChange={(e) => setSecondaryColor(e.target.value)}
                />
              </label>
            </div>
            <div
              className="rounded-xl border bg-contrast p-4 flex items-center gap-3 min-w-0"
              style={{ borderColor: primaryColor }}
            >
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoUrl} alt="" className="h-10 w-auto max-w-[10rem] rounded-lg object-contain shrink-0" />
              ) : (
                <div className="h-10 w-10 rounded-lg shrink-0" style={{ backgroundColor: primaryColor }} />
              )}
              <div className="min-w-0">
                <p className="font-semibold text-foreground break-words">
                  {storeName || progress?.storeName || 'Store'}
                </p>
                <p className="text-xs text-foreground/50">Storefront preview</p>
              </div>
            </div>
            <div className="rounded-xl border border-foreground/10 bg-contrast/50 p-4">
              <StoreCurrencySettingsFields
                enabledRegions={currencyEnabled}
                defaultRegion={currencyDefault}
                onEnabledChange={setCurrencyEnabled}
                onDefaultChange={setCurrencyDefault}
                labelClassName={labelClass}
                disabled={saving}
              />
            </div>
          </form>
        ) : null}

        {hasStore && activeStep === 'domains' ? (
          <div className="space-y-4">
            {domains.length > 0 ? (
              <ul className="space-y-2.5">
                {domains.map((d) => (
                  <li
                    key={d.id}
                    className="rounded-xl border border-foreground/10 bg-contrast p-4 space-y-2.5 min-w-0"
                  >
                    <div className="min-w-0 break-words">
                      <p className="text-[15px] font-semibold text-foreground">{d.hostname}</p>
                      <p className="mt-1 text-xs text-foreground/50">
                        {d.domainType}
                        {d.isPrimary ? ' · primary' : ''} · {d.verificationStatus}
                        {d.tlsStatus ? ` · TLS ${d.tlsStatus}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {d.verificationStatus !== 'Verified' ? (
                        <button
                          type="button"
                          disabled={saving}
                          className="touch-manipulation rounded-md bg-button text-button-text px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                          onClick={async () => {
                            setSaving(true);
                            try {
                              await platformService.verifyDomain(d.id);
                              await refresh();
                              notificationService.success('Domain verified via DNS');
                            } catch (err) {
                              notificationService.error(getApiErrorMessage(err, 'DNS verification failed'));
                            } finally {
                              setSaving(false);
                            }
                          }}
                        >
                          Check DNS
                        </button>
                      ) : null}
                      {!d.isPrimary && d.verificationStatus === 'Verified' ? (
                        <button
                          type="button"
                          disabled={saving}
                          className="touch-manipulation rounded-md border border-foreground/15 px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                          onClick={async () => {
                            setSaving(true);
                            try {
                              await platformService.setPrimaryDomain(d.id);
                              await refresh();
                              notificationService.success('Primary domain updated');
                            } catch (err) {
                              notificationService.error(getApiErrorMessage(err, 'Could not set primary'));
                            } finally {
                              setSaving(false);
                            }
                          }}
                        >
                          Make primary
                        </button>
                      ) : null}
                      {d.tlsStatus === 'Pending' ? (
                        <button
                          type="button"
                          disabled={saving}
                          className="touch-manipulation rounded-md border border-foreground/15 px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                          onClick={async () => {
                            setSaving(true);
                            try {
                              await platformService.markDomainTlsReady(d.id);
                              await refresh();
                              notificationService.success('TLS marked ready');
                            } catch (err) {
                              notificationService.error(getApiErrorMessage(err, 'Could not mark TLS ready'));
                            } finally {
                              setSaving(false);
                            }
                          }}
                        >
                          Mark TLS ready
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={saving}
                        className="touch-manipulation rounded-md border border-red-400/35 text-red-800 px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                        onClick={async () => {
                          if (!window.confirm(`Delete ${d.hostname}?`)) return;
                          setSaving(true);
                          try {
                            await platformService.deleteDomain(d.id);
                            await refresh();
                            notificationService.success('Domain deleted');
                          } catch (err) {
                            notificationService.error(getApiErrorMessage(err, 'Could not delete domain'));
                          } finally {
                            setSaving(false);
                          }
                        }}
                      >
                        Delete
                      </button>
                    </div>
                    {d.verificationToken && d.verificationStatus !== 'Verified' ? (
                      <div className="rounded-lg bg-foreground/[0.04] border border-foreground/8 p-3 text-xs text-foreground/70 space-y-1 break-all">
                        <p className="font-semibold text-foreground">Add this DNS TXT record</p>
                        <p>
                          Host: <code>_storepilot.{d.hostname}</code>
                        </p>
                        <p>
                          Value: <code>{d.verificationToken}</code>
                        </p>
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-foreground/55">
                Your platform subdomain is already available. Custom domains are optional.
              </p>
            )}

            <form onSubmit={addDomain} className="space-y-3 rounded-xl border border-foreground/10 bg-contrast p-4">
              <label className={labelClass} htmlFor="ob-domain">
                Custom hostname
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="ob-domain"
                  className={`${fieldClass} flex-1`}
                  value={domainHost}
                  onChange={(e) => setDomainHost(e.target.value)}
                  placeholder="www.yourstore.com"
                />
                <button
                  type="submit"
                  disabled={saving || !domainHost.trim()}
                  className="touch-manipulation shrink-0 rounded-md border border-foreground/15 px-4 py-3 text-sm font-semibold disabled:opacity-40"
                >
                  Add
                </button>
              </div>
            </form>
          </div>
        ) : null}

        {hasStore && activeStep === 'publish' ? (
          <div className="space-y-4">
            {published ? (
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/8 p-5 flex gap-3">
                <CheckCircle2 className="h-6 w-6 text-emerald-700 shrink-0" strokeWidth={1.75} aria-hidden />
                <div>
                  <p className="text-sm font-semibold text-foreground">Published and ready</p>
                  <p className="mt-1 text-sm text-foreground/60 leading-relaxed">
                    Customers can shop on your storefront. Keep refining catalog and settings in admin.
                  </p>
                </div>
              </div>
            ) : null}
            <dl className="rounded-xl border border-foreground/10 bg-contrast divide-y divide-foreground/8">
              {[
                ['Business', progress?.businessName],
                ['Store', progress?.storeName],
                ['Slug', progress?.storeSlug],
                ['Host', progress?.primaryHostname || '—'],
                ['Theme', progress?.themeId],
                ['Status', progress?.step],
              ].map(([k, v]) => (
                <div key={String(k)} className="flex items-baseline justify-between gap-4 px-4 py-3 text-sm">
                  <dt className="text-foreground/45 shrink-0">{k}</dt>
                  <dd className="text-foreground font-medium text-right break-words min-w-0">{v || '—'}</dd>
                </div>
              ))}
            </dl>
            {published ? (
              <Link
                href="/"
                className="inline-flex text-sm font-semibold text-button touch-manipulation"
              >
                Open storefront →
              </Link>
            ) : null}
          </div>
        ) : null}
      </OnboardingStepFrame>
    </OnboardingShell>
  );
}
