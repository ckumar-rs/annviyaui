import { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { SEO } from '@/components/SEO';

const NAV = [
  { href: '#product', label: 'Product' },
  { href: '#modules', label: 'Modules' },
  { href: '#who', label: 'Who' },
  { href: '#compare', label: 'Compare' },
  { href: '#plans', label: 'Plans' },
  { href: '#about', label: 'About' },
  { href: '#resources', label: 'Resources' },
] as const;

type Props = {
  children: React.ReactNode;
  announcement?: string;
};

export function MarketingShell({
  children,
  announcement = 'From ₹5,999/mo — honest price, no intro bait · Yearly ₹59,990 (~₹5,000/mo) · Live catalog & checkout',
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  return (
    <>
      <SEO
        title="Tillwise by Contrivya — Commerce software for modern retailers"
        description="Tillwise is multi-tenant commerce software from Contrivya. Launch a branded storefront with catalog, checkout, and store admin — without building a custom platform."
        keywords="Tillwise, Contrivya, commerce software, white-label ecommerce, multi-tenant storefront, retail ecommerce platform"
        image="/marketing/storepilot-storefront.png"
      />
      <Head>
        <meta name="author" content="Contrivya" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'Organization',
                  '@id': 'https://contrivya.com/#organization',
                  name: 'Contrivya',
                  url: 'https://contrivya.com',
                  description: 'Software company building commerce and business platforms.',
                },
                {
                  '@type': 'SoftwareApplication',
                  name: 'Tillwise',
                  applicationCategory: 'BusinessApplication',
                  operatingSystem: 'Web',
                  description:
                    'Multi-tenant commerce software: branded storefront, catalog, checkout, and store admin.',
                  offers: {
                    '@type': 'Offer',
                    price: '5999',
                    priceCurrency: 'INR',
                    description: 'Starter plan from ₹5,999/mo',
                  },
                  provider: { '@id': 'https://contrivya.com/#organization' },
                },
              ],
            }),
          }}
        />
      </Head>
      <div className="marketing-root min-h-screen bg-[#f7f8f6] text-slate-900 antialiased">
        <a
          href="#plans"
          className="block border-b border-slate-200/80 bg-white px-4 py-2.5 text-center text-sm text-slate-600"
        >
          {announcement}{' '}
          <span className="font-semibold text-teal-800 underline decoration-teal-600/40 underline-offset-2">
            See plans
          </span>
        </a>

        <header
          className={`sticky top-0 z-50 border-b transition-[background-color,box-shadow,border-color] duration-300 ${
            scrolled
              ? 'border-slate-200/90 bg-white/90 shadow-sm backdrop-blur-md'
              : 'border-transparent bg-[#f7f8f6]/90 backdrop-blur-sm'
          }`}
        >
          <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:h-[4.25rem] sm:px-6">
            <Link href="/storepilot" className="group flex min-w-0 items-center gap-2.5 touch-manipulation">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-800 text-white shadow-[0_10px_24px_-12px_rgba(15,118,110,0.85)] transition-transform duration-300 group-hover:scale-[1.04] sm:h-10 sm:w-10">
                <BagMark className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-display text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                  Tillwise
                </span>
                <span className="hidden text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500 sm:block">
                  by Contrivya
                </span>
              </span>
            </Link>

            <nav className="ml-4 hidden flex-1 items-center justify-center gap-1 lg:flex" aria-label="Marketing">
              {NAV.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="rounded-full px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-white hover:text-teal-900"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <Link
                href="/login"
                className="hidden rounded-full px-3 py-2 text-sm font-semibold text-slate-700 touch-manipulation hover:text-teal-900 sm:inline"
              >
                Sign in
              </Link>
              <Link
                href="/register?redirect=/onboarding"
                className="inline-flex touch-manipulation items-center rounded-full bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_12px_28px_-14px_rgba(15,118,110,0.9)] transition hover:bg-teal-900 sm:px-5"
              >
                Try Tillwise
              </Link>
              <button
                type="button"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-800 touch-manipulation lg:hidden"
                aria-expanded={menuOpen}
                aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                onClick={() => setMenuOpen((v) => !v)}
              >
                {menuOpen ? (
                  <span className="text-lg leading-none">×</span>
                ) : (
                  <span className="flex flex-col gap-1.5" aria-hidden>
                    <span className="block h-0.5 w-4 bg-slate-800" />
                    <span className="block h-0.5 w-4 bg-slate-800" />
                    <span className="block h-0.5 w-4 bg-slate-800" />
                  </span>
                )}
              </button>
            </div>
          </div>

          {menuOpen ? (
            <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
              <nav className="flex flex-col gap-1" aria-label="Mobile">
                {NAV.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    className="rounded-xl px-3 py-3 text-base font-medium text-slate-800 touch-manipulation hover:bg-slate-50"
                    onClick={() => setMenuOpen(false)}
                  >
                    {item.label}
                  </a>
                ))}
                <Link
                  href="/login"
                  className="rounded-xl px-3 py-3 text-base font-medium text-slate-800 touch-manipulation hover:bg-slate-50"
                  onClick={() => setMenuOpen(false)}
                >
                  Sign in
                </Link>
              </nav>
            </div>
          ) : null}
        </header>

        <main>{children}</main>

        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
            <div className="sm:col-span-2 lg:col-span-1">
              <p className="font-display text-xl font-bold text-slate-900">Tillwise</p>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Commerce software by Contrivya — storefront, catalog, checkout, and admin.
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Product</p>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>
                  <a href="#modules" className="hover:text-teal-800">
                    Modules
                  </a>
                </li>
                <li>
                  <a href="#plans" className="hover:text-teal-800">
                    Plans
                  </a>
                </li>
                <li>
                  <Link href="/register?redirect=/onboarding" className="hover:text-teal-800">
                    Start a store
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Company</p>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>
                  <Link href="/about" className="hover:text-teal-800">
                    About
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-teal-800">
                    Contact
                  </Link>
                </li>
                <li>
                  <Link href="/help" className="hover:text-teal-800">
                    Help
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Legal</p>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>
                  <Link href="/terms" className="hover:text-teal-800">
                    Terms
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="hover:text-teal-800">
                    Privacy
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-100 py-6 text-center text-xs text-slate-500">
            © {new Date().getFullYear()} Tillwise · Contrivya
          </div>
        </footer>
      </div>
    </>
  );
}

function BagMark({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M6 8h12l-.8 11.2a2 2 0 01-2 1.8H8.8a2 2 0 01-2-1.8L6 8z"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="M9 8V6.5a3 3 0 016 0V8"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}
