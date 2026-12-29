import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import publicApiClient from '@/services/publicApiClient';
import type { PlatformPlan } from '@/services/billingService';
import { formatEntitlementBullet, sortEntitlements } from '@/lib/entitlements';

const PRODUCT_TABS = [
  {
    id: 'storefront',
    label: 'Storefront',
    title: 'Shoppers get a branded store that feels native',
    body: 'Discovery home, product customization, cart, guest checkout, and PWA install — under your logo and colors.',
    points: ['Category tiles & promo carousel', 'Wristband / color surcharges', 'Help composer + AI chat'],
    image: '/marketing/storepilot-storefront.png',
    imageAlt: 'Live Tillwise storefront home with branded hero and catalog tiles',
  },
  {
    id: 'admin',
    label: 'Store admin',
    title: 'Owners run the business from one console',
    body: 'Orders, catalog, coupons, gift cards, slideshow, team, and support inbox — scoped to the tenant.',
    points: ['Orders & returns', 'Inventory & media', 'Admin AI assistant (read-only)'],
    image: '/marketing/storepilot-admin.png',
    imageAlt: 'Store admin dashboard with revenue chart, KPIs, and order status',
  },
  {
    id: 'checkout',
    label: 'Checkout',
    title: 'Payments that match how you sell',
    body: 'Stripe or Razorpay online, plus Cash on Delivery when you enable it. Totals, tax, and free-ship rules stay consistent.',
    points: ['Card & wallets', 'COD toggle', 'Gift cards & coupons'],
    image: '/marketing/storepilot-checkout.png',
    imageAlt: 'Checkout with shipping address, order items, and Stripe or COD payment',
  },
  {
    id: 'platform',
    label: 'Platform',
    title: 'Contrivya runs the multi-tenant backbone',
    body: 'Plans, domains, gateways, themes, and ops — so each retailer launches without a custom rebuild.',
    points: ['Onboarding wizard', 'Impersonation & ops', 'Usage & invoices'],
    image: '/marketing/storepilot-platform.png',
    imageAlt: 'Platform console overview with tenants, GMV, and onboarding funnel',
  },
] as const;

const GALLERY = [
  {
    src: '/marketing/storepilot-catalog.png',
    alt: 'Product catalog grid with filters and live inventory',
    caption: 'Browse the catalog',
  },
  {
    src: '/marketing/storepilot-pdp.png',
    alt: 'Product detail page with pricing, stock, and add to cart',
    caption: 'Open a product',
  },
  {
    src: '/marketing/storepilot-cart.png',
    alt: 'Cart drawer with line items, free shipping unlock, and totals',
    caption: 'Review the cart',
  },
] as const;

const MODULES = [
  { title: 'White-label branding', body: 'Logo, colors, themes, and store name resolve per tenant.' },
  { title: 'Live catalog', body: 'Products, variants, media, and inventory from your Postgres tenant.' },
  { title: 'Conversion tools', body: 'Bundles, upsells, free-ship unlocks, coupons, and gift cards.' },
  { title: 'Support tickets', body: 'Contact and chatbot create store-scoped tickets for admin inbox.' },
  { title: 'Agent assistants', body: 'Storefront + admin chat with tools over catalog, orders, and tickets.' },
  { title: 'PWA ready', body: 'Installable storefront with offline page and production service worker.' },
] as const;

const CHANNELS = [
  {
    title: 'Independent retailers',
    body: 'Launch a branded shop without hiring a full engineering team.',
  },
  {
    title: 'Specialty & custom goods',
    body: 'Color, size, and wristband-style customization with surcharge pricing.',
  },
  {
    title: 'Multi-store operators',
    body: 'Platform console for plans, fees, domains, and health across tenants.',
  },
] as const;

const COMPARE_ROWS = [
  { label: 'Branded storefront', diy: 'Build yourself', sp: 'Included' },
  { label: 'Tenant isolation', diy: 'Custom work', sp: 'Built-in' },
  { label: 'Checkout + COD', diy: 'Integrate gateways', sp: 'Configured per store' },
  { label: 'Admin ops', diy: 'Admin panel from scratch', sp: 'Ready console' },
  { label: 'AI assistants', diy: 'Bolt-on later', sp: 'Storefront + admin' },
  { label: 'Time to first sale', diy: 'Weeks–months', sp: 'Days via onboarding' },
] as const;

const RESOURCES = [
  {
    title: 'Start onboarding',
    body: 'Create an account and provision your first store.',
    href: '/register?redirect=/onboarding',
  },
  {
    title: 'Browse a live demo store',
    body: 'See discovery, cart, and checkout on a real tenant storefront.',
    href: '/',
  },
  {
    title: 'Talk to us',
    body: 'Questions about plans, migration, or white-label.',
    href: '/contact',
  },
] as const;

function formatPlanPrice(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currency || 'USD',
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

/** Effective monthly when yearly is billed upfront (Shopify-style price framing). */
function effectiveMonthly(yearlyPrice: number) {
  return Math.round(yearlyPrice / 12);
}

function yearlySavingsPercent(monthlyPrice: number, yearlyPrice: number) {
  const full = monthlyPrice * 12;
  if (full <= 0 || yearlyPrice <= 0 || yearlyPrice >= full) return null;
  return Math.round(((full - yearlyPrice) / full) * 100);
}

export function MarketingLanding() {
  const [tab, setTab] = useState<(typeof PRODUCT_TABS)[number]['id']>('storefront');
  // Default yearly — same trick Shopify uses: show the lower effective monthly.
  const [interval, setInterval] = useState<'monthly' | 'yearly'>('yearly');
  const [plans, setPlans] = useState<PlatformPlan[]>([]);
  const [plansError, setPlansError] = useState<string | null>(null);
  const [plansLoading, setPlansLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    publicApiClient
      .get<PlatformPlan[] | { value?: PlatformPlan[] }>('/billing/plans')
      .then(({ data }) => {
        if (cancelled) return;
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.value)
            ? data.value
            : [];
        setPlans([...list].filter((p) => p.isActive !== false).sort((a, b) => a.sortOrder - b.sortOrder));
      })
      .catch(() => {
        if (!cancelled) setPlansError('Plans could not be loaded right now.');
      })
      .finally(() => {
        if (!cancelled) setPlansLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const activeTab = useMemo(
    () => PRODUCT_TABS.find((t) => t.id === tab) ?? PRODUCT_TABS[0],
    [tab]
  );

  const lowestMonthly = useMemo(() => {
    if (!plans.length) return null;
    const amounts = plans.map((p) => p.monthlyPrice).filter((n) => typeof n === 'number');
    if (!amounts.length) return null;
    const min = Math.min(...amounts);
    return formatPlanPrice(min, plans[0]?.currency || 'USD');
  }, [plans]);

  return (
    <>
      {/* Hero — brand first, full-bleed atmosphere */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden
          style={{
            background:
              'radial-gradient(ellipse 70% 55% at 15% 10%, rgba(45,212,191,0.28), transparent 55%), radial-gradient(ellipse 50% 40% at 90% 0%, rgba(15,118,110,0.14), transparent 50%), linear-gradient(180deg, #f7f8f6 0%, #eef5f3 45%, #f7f8f6 100%)',
          }}
        />
        <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-24 sm:pt-20">
          <p className="fade-in-up font-display text-sm font-semibold uppercase tracking-[0.22em] text-teal-800">
            Tillwise by Contrivya
          </p>
          <h1 className="fade-in-up mt-4 max-w-3xl font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
            Commerce software
            <span className="block text-teal-800">for modern retailers.</span>
          </h1>
          <p
            className="fade-in-up mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg"
            style={{ animationDelay: '80ms' }}
          >
            Tillwise is multi-tenant ecommerce software: each merchant gets a branded storefront, live
            catalog, checkout, and store admin — built by Contrivya so you do not rebuild the stack for
            every brand.
          </p>
          <div
            className="fade-in-up mt-8 flex flex-wrap items-center gap-3"
            style={{ animationDelay: '140ms' }}
          >
            <Link
              href="/register?redirect=/onboarding"
              className="inline-flex touch-manipulation items-center rounded-full bg-teal-800 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_16px_40px_-18px_rgba(15,118,110,0.95)] transition hover:-translate-y-0.5 hover:bg-teal-900"
            >
              Try Tillwise
            </Link>
            <a
              href="#plans"
              className="inline-flex touch-manipulation items-center rounded-full border border-slate-300/90 bg-white/80 px-6 py-3.5 text-sm font-semibold text-slate-800 backdrop-blur transition hover:border-teal-700/40 hover:text-teal-900"
            >
              See plans
              {lowestMonthly ? <span className="ml-2 font-normal text-slate-500">from {lowestMonthly}</span> : null}
            </a>
          </div>
        </div>
      </section>

      {/* Product tabs */}
      <section id="product" className="scroll-mt-24 border-y border-slate-200/80 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-800">Product</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            One platform. Every merchant surface.
          </h2>
          <div
            role="tablist"
            aria-label="Product areas"
            className="mt-8 flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {PRODUCT_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                className={`shrink-0 touch-manipulation rounded-full px-4 py-2.5 text-sm font-semibold transition ${
                  tab === t.id
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                }`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div
            role="tabpanel"
            className="fade-in-up mt-8 grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center"
            key={activeTab.id}
          >
            <div>
              <h3 className="font-display text-2xl font-bold text-slate-900">{activeTab.title}</h3>
              <p className="mt-3 text-base leading-relaxed text-slate-600">{activeTab.body}</p>
              <ul className="mt-5 space-y-2">
                {activeTab.points.map((p) => (
                  <li key={p} className="flex gap-2 text-sm text-slate-700">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-700" aria-hidden />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-[0_28px_60px_-36px_rgba(15,23,42,0.55)]">
              <div className="flex items-center gap-2 border-b border-slate-200/90 bg-white px-3 py-2.5">
                <span className="flex gap-1.5" aria-hidden>
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                </span>
                <p className="min-w-0 flex-1 truncate rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-500">
                  {activeTab.label}
                </p>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element -- static marketing captures from public/ */}
              <img
                src={activeTab.image}
                alt={activeTab.imageAlt}
                className="block h-auto w-full object-cover object-top"
                loading={activeTab.id === 'storefront' ? 'eager' : 'lazy'}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Product walkthrough */}
      <section aria-label="Storefront walkthrough" className="border-b border-slate-200/80 bg-slate-50/80">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-800">Storefront</p>
          <h2 className="mt-2 max-w-2xl font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            From browse to cart in three steps
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Shoppers find products, check price and stock, then confirm the order before payment.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {GALLERY.map((shot, index) => (
              <figure key={shot.src} className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element -- static marketing captures from public/ */}
                <img src={shot.src} alt={shot.alt} className="aspect-[16/10] w-full object-cover object-top" loading="lazy" />
                <figcaption className="border-t border-slate-100 px-3 py-2.5 text-sm font-medium text-slate-700">
                  <span className="mr-2 tabular-nums text-slate-400">{index + 1}</span>
                  {shot.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Modules */}
      <section id="modules" className="scroll-mt-24">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-800">Modules</p>
          <h2 className="mt-2 max-w-2xl font-display text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            Everything a modern retailer needs to sell online
          </h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((m) => (
              <article key={m.title} className="border-t border-teal-800/20 pt-5">
                <h3 className="font-display text-lg font-bold text-slate-900">{m.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{m.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Who */}
      <section id="who" className="scroll-mt-24 border-y border-slate-200/80 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-800">Who it is for</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            Built for retailers who need software, not a science project
          </h2>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {CHANNELS.map((c) => (
              <article key={c.title}>
                <h3 className="font-display text-xl font-bold text-slate-900">{c.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{c.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Compare */}
      <section id="compare" className="scroll-mt-24">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-800">Compare</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            Tillwise vs building it yourself
          </h2>
          <div className="mt-8 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold sm:px-5">Capability</th>
                  <th className="px-4 py-3 font-semibold sm:px-5">DIY stack</th>
                  <th className="px-4 py-3 font-semibold text-teal-900 sm:px-5">Tillwise</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE_ROWS.map((row) => (
                  <tr key={row.label} className="border-b border-slate-100 last:border-0">
                    <td className="px-4 py-3.5 font-medium text-slate-900 sm:px-5">{row.label}</td>
                    <td className="px-4 py-3.5 text-slate-500 sm:px-5">{row.diy}</td>
                    <td className="px-4 py-3.5 font-medium text-teal-900 sm:px-5">{row.sp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Plans — lead with honest steady-state price (not intro bait like ₹20/mo promos). */}
      <section id="plans" className="scroll-mt-24 border-y border-slate-200/80 bg-slate-950 text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-300">Plans</p>
          <div className="mt-2 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                From ₹5,999/mo — the price you keep
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/65 sm:text-base">
                No intro bait that jumps after three months. Starter is ₹5,999/mo or ₹59,990/yr
                (~₹5,000/mo) — white-label storefront, admin, and checkout included.
              </p>
            </div>
            <div className="inline-flex rounded-full border border-white/15 bg-white/5 p-1">
              {(['monthly', 'yearly'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`rounded-full px-4 py-2 text-sm font-semibold capitalize touch-manipulation ${
                    interval === opt ? 'bg-white text-slate-900' : 'text-white/75 hover:text-white'
                  }`}
                  onClick={() => setInterval(opt)}
                >
                  {opt === 'yearly' ? 'Yearly · best value' : 'Monthly'}
                </button>
              ))}
            </div>
          </div>

          {plansLoading ? (
            <p className="mt-10 text-sm text-white/60">Loading plans…</p>
          ) : plansError ? (
            <p className="mt-10 text-sm text-amber-200">{plansError}</p>
          ) : plans.length === 0 ? (
            <p className="mt-10 text-sm text-white/60">No active plans published yet.</p>
          ) : (
            <>
              <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {plans.map((plan, idx) => {
                  const showYearly = interval === 'yearly';
                  const billed = showYearly ? plan.yearlyPrice : plan.monthlyPrice;
                  const heroAmount = showYearly
                    ? effectiveMonthly(plan.yearlyPrice)
                    : plan.monthlyPrice;
                  const savePct = showYearly
                    ? yearlySavingsPercent(plan.monthlyPrice, plan.yearlyPrice)
                    : null;
                  const bullets = sortEntitlements(plan.entitlements || [])
                    .filter((e) => e.isEnabled)
                    .slice(0, 6)
                    .map((e) => formatEntitlementBullet(e));
                  const featured = plan.id === 'starter' || idx === 0;
                  return (
                    <article
                      key={plan.id}
                      className={`flex flex-col rounded-3xl border p-6 ${
                        featured
                          ? 'border-teal-400/50 bg-gradient-to-b from-teal-900/80 to-slate-900 shadow-[0_24px_60px_-28px_rgba(45,212,191,0.45)]'
                          : 'border-white/10 bg-white/[0.04]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-display text-xl font-bold">{plan.name}</h3>
                        {featured ? (
                          <span className="shrink-0 rounded-full bg-teal-400/20 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-teal-200">
                            Best start
                          </span>
                        ) : savePct ? (
                          <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/70">
                            Save {savePct}%
                          </span>
                        ) : null}
                      </div>
                      {plan.description ? (
                        <p className="mt-2 text-sm text-white/65">{plan.description}</p>
                      ) : null}
                      <p className="mt-6 font-display text-4xl font-bold tracking-tight">
                        {formatPlanPrice(heroAmount, plan.currency)}
                        <span className="ml-1 text-base font-medium text-white/55">/mo</span>
                      </p>
                      <p className="mt-1 text-sm text-white/55">
                        {showYearly
                          ? `Billed ${formatPlanPrice(billed, plan.currency)}/yr${
                              savePct ? ` · save ${savePct}%` : ''
                            }`
                          : 'Billed monthly · switch to yearly to save'}
                      </p>
                      <ul className="mt-6 flex-1 space-y-2 text-sm text-white/80">
                        {bullets.length ? (
                          bullets.map((b) => (
                            <li key={b} className="flex gap-2">
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-300" />
                              {b}
                            </li>
                          ))
                        ) : (
                          <li className="text-white/50">Core storefront & admin included</li>
                        )}
                      </ul>
                      <Link
                        href="/register?redirect=/onboarding"
                        className={`mt-8 inline-flex touch-manipulation items-center justify-center rounded-full px-5 py-3 text-sm font-semibold transition ${
                          featured
                            ? 'bg-white text-slate-900 hover:bg-teal-50'
                            : 'border border-white/20 bg-white/5 text-white hover:bg-white/10'
                        }`}
                      >
                        Get started
                      </Link>
                    </article>
                  );
                })}
              </div>
              <p className="mt-8 text-xs leading-relaxed text-white/45">
                Prices excl. GST where applicable. Platform GMV fee applies on store sales (Starter
                2.5%). Yearly is billed upfront; effective monthly shown for comparison.
              </p>
            </>
          )}
        </div>
      </section>

      {/* About / E-E-A-T: Who, How, Why */}
      <section id="about" className="scroll-mt-24 border-y border-slate-200/80 bg-[#f7f8f6]">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-800">About</p>
          <h2 className="mt-2 max-w-2xl font-display text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            Who builds Tillwise — and why
          </h2>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            <article className="border-t border-teal-800/25 pt-5">
              <h3 className="font-display text-lg font-bold text-slate-900">Who</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Tillwise is product software from <strong className="font-semibold text-slate-800">Contrivya</strong>,
                a software company. We design and ship multi-tenant commerce platforms — not agency one-offs.
              </p>
            </article>
            <article className="border-t border-teal-800/25 pt-5">
              <h3 className="font-display text-lg font-bold text-slate-900">How</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Engineered as one Next.js storefront + .NET API + Postgres stack per deployment, with
                tenant isolation, Stripe/Razorpay checkout, and store admin. Merchants configure branding
                and catalog; Contrivya maintains the platform.
              </p>
            </article>
            <article className="border-t border-teal-800/25 pt-5">
              <h3 className="font-display text-lg font-bold text-slate-900">Why</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Retailers should not rebuild catalog, cart, payments, and ops for every brand. Tillwise
                exists so you get a production storefront fast, with honest pricing from ₹5,999/mo — not
                intro bait that expires.
              </p>
            </article>
          </div>
          <p className="mt-8 text-sm text-slate-600">
            Questions or migration help?{' '}
            <Link href="/contact" className="font-semibold text-teal-800 hover:underline">
              Contact Contrivya
            </Link>
            {' · '}
            <Link href="/about" className="font-semibold text-teal-800 hover:underline">
              About
            </Link>
            {' · '}
            <Link href="/privacy" className="font-semibold text-teal-800 hover:underline">
              Privacy
            </Link>
            {' · '}
            <Link href="/terms" className="font-semibold text-teal-800 hover:underline">
              Terms
            </Link>
          </p>
        </div>
      </section>

      {/* Resources */}
      <section id="resources" className="scroll-mt-24 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-800">Resources</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            Next steps
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {RESOURCES.map((r) => (
              <Link
                key={r.title}
                href={r.href}
                className="group block border-t border-slate-200 pt-5 touch-manipulation"
              >
                <h3 className="font-display text-lg font-bold text-slate-900 transition group-hover:text-teal-800">
                  {r.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{r.body}</p>
                <span className="mt-4 inline-block text-sm font-semibold text-teal-800">Continue →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="relative overflow-hidden border-t border-teal-900/20">
        <div
          className="absolute inset-0 bg-gradient-to-br from-teal-800 via-teal-950 to-slate-950"
          aria-hidden
        />
        <div className="relative mx-auto flex max-w-6xl flex-col gap-6 px-4 py-16 sm:flex-row sm:items-end sm:justify-between sm:px-6 sm:py-20">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Start your Tillwise store
            </h2>
            <p className="mt-3 text-base text-teal-50/80">
              Create an account, finish onboarding, and open a branded storefront — software from Contrivya.
            </p>
          </div>
          <Link
            href="/register?redirect=/onboarding"
            className="inline-flex shrink-0 touch-manipulation items-center justify-center rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-slate-900 transition hover:bg-teal-50"
          >
            Try Tillwise
          </Link>
        </div>
      </section>

    </>
  );
}
