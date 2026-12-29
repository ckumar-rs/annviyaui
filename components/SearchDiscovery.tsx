import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { productService, type Product } from '@/services/productService';
import { useVoiceSearch } from '@/hooks/useVoiceSearch';
import { useImageSearch } from '@/hooks/useImageSearch';
import { VoiceSearchButton } from '@/components/VoiceSearchButton';
import { ImageSearchButton } from '@/components/ImageSearchButton';
import {
  clearRecentSearches,
  getRecentSearches,
  pushRecentSearch,
} from '@/lib/recentSearches';
import { productHref } from '@/lib/productRoutes';
import { useDebouncedValue } from '@/lib/useDebouncedValue';
import { useCurrency } from '@/context/CurrencyContext';

export type SearchDiscoveryProps = {
  open: boolean;
  onClose: () => void;
  /** Auto-start voice when overlay opens */
  autoVoice?: boolean;
  /** Auto-open image picker when overlay opens */
  autoImage?: boolean;
  storeName?: string;
};

type CategoryTile = { name: string; count: number; imageUrl?: string | null };

const BROWSE_SCREENS = [
  {
    href: '/products',
    label: 'Shop rice',
    blurb: 'Full catalog',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.75}
        d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
      />
    ),
  },
  {
    href: '/new-arrivals',
    label: 'New',
    blurb: 'Latest drops',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.75}
        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    ),
  },
  {
    href: '/best-sellers',
    label: 'Best sellers',
    blurb: 'Customer picks',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.75}
        d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
      />
    ),
  },
  {
    href: '/collections',
    label: 'Collections',
    blurb: 'Curated sets',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.75}
        d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
      />
    ),
  },
  {
    href: '/wishlist',
    label: 'Wishlist',
    blurb: 'Saved items',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.75}
        d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
      />
    ),
  },
  {
    href: '/cart',
    label: 'Cart',
    blurb: 'Checkout next',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.75}
        d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
      />
    ),
  },
] as const;

const QUICK_CHIPS = [
  { label: 'Best sellers', href: '/best-sellers' },
  { label: 'New arrivals', href: '/new-arrivals' },
  { label: 'Collections', href: '/collections' },
  { label: 'On sale', href: '/products?search=sale' },
  { label: 'In stock', href: '/products' },
] as const;

const FLOW_CARDS = [
  {
    href: '/products',
    title: 'Browse & filter',
    desc: 'Categories, price, sort',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.75}
        d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
      />
    ),
  },
  {
    href: '/checkout',
    title: 'Checkout',
    desc: 'Pay or cash on delivery',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.75}
        d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
      />
    ),
  },
  {
    href: '/orders',
    title: 'My orders',
    desc: 'Track deliveries',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.75}
        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
      />
    ),
  },
] as const;

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

function asList(data: Product[] | { products: Product[] }): Product[] {
  return Array.isArray(data) ? data : data.products || [];
}

export function SearchDiscovery({
  open,
  onClose,
  autoVoice = false,
  autoImage = false,
  storeName,
}: SearchDiscoveryProps) {
  const { format } = useCurrency();
  const router = useRouter();
  const searchId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query, 220);
  const [recent, setRecent] = useState<string[]>([]);
  const [catalog, setCatalog] = useState<Product[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const autoVoiceDone = useRef(false);
  const autoImageDone = useRef(false);

  const commitSearch = useCallback(
    (raw: string) => {
      const q = raw.trim();
      if (!q) return;
      pushRecentSearch(q);
      setRecent(getRecentSearches());
      onClose();
      void router.push(`/products?search=${encodeURIComponent(q)}`);
    },
    [onClose, router]
  );

  const voice = useVoiceSearch({
    onFinalQuery: (q) => {
      if (!q) return;
      setQuery(q);
      commitSearch(q);
    },
    onInterim: (t) => setQuery(t),
  });

  const imageSearch = useImageSearch({
    onResult: (r) => {
      setQuery(r.query);
      commitSearch(r.query);
    },
  });

  useEffect(() => {
    if (!open) {
      voice.stop();
      setQuery('');
      autoVoiceDone.current = false;
      autoImageDone.current = false;
      return;
    }
    setRecent(getRecentSearches());
    const t = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on open
  }, [open]);

  useEffect(() => {
    if (!open || !autoVoice || autoVoiceDone.current) return;
    autoVoiceDone.current = true;
    const t = window.setTimeout(() => voice.start(), 120);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, autoVoice]);

  useEffect(() => {
    if (!open || !autoImage || autoImageDone.current) return;
    autoImageDone.current = true;
    const t = window.setTimeout(() => imageSearch.openPicker(), 140);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, autoImage]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoadingCatalog(true);
    productService
      .getAll({ page: 1, pageSize: 48 })
      .then((raw) => {
        if (!cancelled) setCatalog(asList(raw));
      })
      .catch(() => {
        if (!cancelled) setCatalog([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingCatalog(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        voice.stop();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, voice.stop]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const categories: CategoryTile[] = useMemo(() => {
    const map = new Map<string, CategoryTile>();
    for (const p of catalog) {
      if (!p.category) continue;
      const existing = map.get(p.category);
      if (existing) existing.count += 1;
      else {
        map.set(p.category, {
          name: p.category,
          count: 1,
          imageUrl: p.images?.[0] || p.imageUrl || null,
        });
      }
    }
    return [...map.values()].sort((a, b) => b.count - a.count).slice(0, 12);
  }, [catalog]);

  const liveHits = useMemo(() => {
    const q = debounced.trim().toLowerCase();
    if (q.length < 2) return [];
    return catalog
      .filter((p) => {
        const hay = `${p.name} ${p.category} ${(p.colors || []).join(' ')}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 4);
  }, [catalog, debounced]);

  const matchingCategories = useMemo(() => {
    const q = debounced.trim().toLowerCase();
    if (q.length < 2) return [];
    return categories
      .filter((c) => c.name.toLowerCase().includes(q))
      .slice(0, 4);
  }, [categories, debounced]);

  const popularTerms = useMemo(() => {
    const fromCats = categories.slice(0, 4).map((c) => c.name);
    const fromNames = catalog
      .slice(0, 8)
      .map((p) => p.name.split(/\s+/).slice(0, 2).join(' '))
      .filter(Boolean);
    return [...new Set([...fromCats, ...fromNames])].slice(0, 6);
  }, [categories, catalog]);

  if (!open) return null;

  const status =
    voice.error ||
    imageSearch.error ||
    (imageSearch.processing
      ? 'Matching your photo to the catalog…'
      : voice.listening
        ? 'Listening — say a product or color'
        : voice.processing
          ? 'Understanding…'
          : null);

  return (
    <div
      className="search-discovery fixed inset-0 z-[80] flex flex-col bg-[#f4f7fa]/97 backdrop-blur-xl"
      role="dialog"
      aria-modal="true"
      aria-label="Search the store"
    >
      {imageSearch.fileInput}

      <div className="border-b border-slate-200/80 bg-white/90 pt-[env(safe-area-inset-top,0px)] shadow-[0_1px_0_rgba(15,23,42,0.04)]">
        <div className="page-shell flex items-center gap-2 py-3 sm:gap-3">
          <form
            className="relative min-w-0 flex-1"
            onSubmit={(e) => {
              e.preventDefault();
              commitSearch(query);
            }}
          >
            <label htmlFor={searchId} className="sr-only">
              Search {storeName || 'products'}
            </label>
            <svg
              className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.75}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              id={searchId}
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => {
                voice.clearError();
                imageSearch.clearError();
                setQuery(e.target.value);
              }}
              placeholder={`Search ${storeName || 'the catalog'}…`}
              className={`w-full rounded-2xl border bg-slate-50 py-3 pl-11 pr-[5.75rem] text-[15px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:bg-white focus:ring-4 ${
                voice.listening || imageSearch.processing
                  ? 'border-teal-600/50 focus:ring-teal-600/15'
                  : 'border-slate-200 focus:border-teal-600/40 focus:ring-teal-600/10'
              }`}
              autoComplete="off"
              autoCorrect="off"
            />
            <div className="absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center gap-0.5">
              <ImageSearchButton
                processing={imageSearch.processing}
                onClick={imageSearch.openPicker}
                size="md"
              />
              <VoiceSearchButton
                supported={voice.supported}
                listening={voice.listening}
                processing={voice.processing}
                onClick={voice.toggle}
                size="md"
              />
            </div>
          </form>
          <button
            type="button"
            onClick={() => {
              voice.stop();
              onClose();
            }}
            className="touch-manipulation shrink-0 rounded-xl px-2.5 py-2.5 text-sm font-semibold text-teal-800 transition hover:bg-teal-50 active:scale-95"
          >
            Cancel
          </button>
        </div>
        {status && (
          <p
            className={`page-shell pb-2 text-[11px] ${
              voice.error || imageSearch.error ? 'text-amber-700' : 'text-teal-800/80'
            }`}
            role="status"
          >
            {status}
          </p>
        )}
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]">
        <div className="page-shell space-y-8 py-5">
          {/* Live typeahead — 4 products + matching categories */}
          {debounced.trim().length >= 2 && (
            <section className="space-y-5">
              {matchingCategories.length > 0 && (
                <div>
                  <h2 className="font-display text-lg font-bold tracking-tight text-slate-900">
                    Categories
                  </h2>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {matchingCategories.map((c) => (
                      <Link
                        key={c.name}
                        href={`/products?category=${encodeURIComponent(c.name)}`}
                        onClick={onClose}
                        className="touch-manipulation rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:border-teal-600/40 hover:text-teal-900 active:scale-95"
                      >
                        {c.name}
                        <span className="ml-1.5 text-xs text-slate-400">{c.count}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <h2 className="font-display text-lg font-bold tracking-tight text-slate-900">
                  Products
                </h2>
                {liveHits.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500">
                    No matches yet — try a color, category, or product name.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
                    {liveHits.map((p) => (
                      <li key={p.id}>
                        <Link
                          href={productHref(p)}
                          onClick={onClose}
                          className="flex items-center gap-3 px-3.5 py-3 transition hover:bg-teal-50/60"
                        >
                          <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200/80">
                            {(p.images?.[0] || p.imageUrl) && (
                              <Image
                                src={p.images?.[0] || p.imageUrl}
                                alt=""
                                fill
                                className="object-contain p-0.5"
                                sizes="48px"
                              />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-slate-900">
                              {p.name}
                            </span>
                            <span className="block truncate text-xs text-slate-500">
                              {p.category}
                              {' · '}
                              {format(p.salePrice ?? p.price)}
                            </span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                <button
                  type="button"
                  onClick={() => commitSearch(debounced)}
                  className="mt-3 w-full rounded-xl border border-teal-700/20 bg-teal-700/5 py-2.5 text-sm font-semibold text-teal-900 transition hover:bg-teal-700/10"
                >
                  Search all for “{debounced.trim()}”
                </button>
              </div>
            </section>
          )}

          {/* Recent — like Mobbin recent context */}
          {recent.length > 0 && debounced.trim().length < 2 && (
            <section>
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-display text-lg font-bold tracking-tight text-slate-900">
                  Recent
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    clearRecentSearches();
                    setRecent([]);
                  }}
                  className="text-xs font-semibold text-slate-500 hover:text-teal-800"
                >
                  Clear
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {recent.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => commitSearch(r)}
                    className="touch-manipulation rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:border-teal-600/40 hover:text-teal-900 active:scale-95"
                  >
                    {r}
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Categories — Trending Apps analogue */}
          {debounced.trim().length < 2 && (
            <>
              <section>
                <h2 className="font-display text-lg font-bold tracking-tight text-slate-900">
                  Shop by category
                </h2>
                <div className="mt-3 -mx-1 overflow-x-auto px-1 pb-1">
                  <div className="flex gap-4">
                    {loadingCatalog && categories.length === 0
                      ? Array.from({ length: 6 }).map((_, i) => (
                          <div key={i} className="w-[4.75rem] shrink-0">
                            <div className="h-[4.75rem] shimmer rounded-[1.35rem]" />
                            <div className="mx-auto mt-2 h-3 w-12 shimmer rounded" />
                          </div>
                        ))
                      : categories.map((c) => (
                          <Link
                            key={c.name}
                            href={`/products?category=${encodeURIComponent(c.name)}`}
                            onClick={onClose}
                            className="pressable-tile group flex w-[4.75rem] shrink-0 flex-col items-center gap-2 touch-manipulation"
                          >
                            <span className="relative flex h-[4.75rem] w-[4.75rem] items-center justify-center overflow-hidden rounded-[1.35rem] bg-gradient-to-br from-teal-50 to-slate-100 ring-1 ring-slate-200/80 transition group-hover:ring-teal-500/40">
                              {c.imageUrl ? (
                                <Image
                                  src={c.imageUrl}
                                  alt=""
                                  fill
                                  className="object-cover"
                                  sizes="76px"
                                />
                              ) : (
                                <span className="font-display text-lg font-bold text-teal-800/70">
                                  {initials(c.name)}
                                </span>
                              )}
                            </span>
                            <span className="line-clamp-2 w-full text-center text-[11px] font-semibold leading-tight text-slate-800">
                              {c.name}
                            </span>
                          </Link>
                        ))}
                  </div>
                </div>
              </section>

              {/* Browse screens grid */}
              <section>
                <h2 className="font-display text-lg font-bold tracking-tight text-slate-900">
                  Browse
                </h2>
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {BROWSE_SCREENS.map((s) => (
                    <Link
                      key={s.href}
                      href={s.href}
                      onClick={onClose}
                      className="group flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm transition hover:border-teal-600/30 hover:shadow-md active:scale-[0.98]"
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700/10 text-teal-800 transition group-hover:bg-teal-700 group-hover:text-white">
                        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          {s.icon}
                        </svg>
                      </span>
                      <span>
                        <span className="block text-sm font-semibold text-slate-900">{s.label}</span>
                        <span className="block text-xs text-slate-500">{s.blurb}</span>
                      </span>
                    </Link>
                  ))}
                </div>
              </section>

              {/* Quick filters — UI Elements chips */}
              <section>
                <h2 className="font-display text-lg font-bold tracking-tight text-slate-900">
                  Quick filters
                </h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {QUICK_CHIPS.map((chip) => (
                    <Link
                      key={chip.label}
                      href={chip.href}
                      onClick={onClose}
                      className="touch-manipulation rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:border-teal-600/35 hover:text-teal-900 active:scale-95"
                    >
                      {chip.label}
                    </Link>
                  ))}
                </div>
              </section>

              {/* Flows */}
              <section>
                <h2 className="font-display text-lg font-bold tracking-tight text-slate-900">
                  Shopping flows
                </h2>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                  {FLOW_CARDS.map((f) => (
                    <Link
                      key={f.href}
                      href={f.href}
                      onClick={onClose}
                      className="flex items-start gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 transition hover:border-teal-600/30 hover:bg-teal-50/40 active:scale-[0.99]"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          {f.icon}
                        </svg>
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-slate-900">{f.title}</span>
                        <span className="block text-xs text-slate-500">{f.desc}</span>
                      </span>
                    </Link>
                  ))}
                </div>
              </section>

              {/* Popular terms — Text in screenshot analogue */}
              {popularTerms.length > 0 && (
                <section>
                  <h2 className="font-display text-lg font-bold tracking-tight text-slate-900">
                    Popular in store
                  </h2>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {popularTerms.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => commitSearch(term)}
                        className="touch-manipulation rounded-full bg-slate-900/5 px-3.5 py-2 text-sm font-medium text-slate-800 transition hover:bg-teal-700/10 hover:text-teal-900 active:scale-95"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
