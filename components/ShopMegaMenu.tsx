import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { productService, type Product } from '@/services/productService';
import type { CategoryTile } from '@/components/ShopByCategory';
import { ProductImage } from '@/components/ProductImage';
import { productHref } from '@/lib/productRoutes';
import { useCurrency } from '@/context/CurrencyContext';
import { IMAGE_SIZES } from '@/lib/imageSizes';

type Props = {
  open: boolean;
  onClose: () => void;
  onKeepOpen?: () => void;
  /** Anchor under header nav */
  className?: string;
};

function asList(raw: Awaited<ReturnType<typeof productService.getAll>>): Product[] {
  return Array.isArray(raw) ? raw : raw.products ?? [];
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

/** Desktop shop mega-menu with mouse-parallax layers. */
export function ShopMegaMenu({ open, onClose, onKeepOpen, className = '' }: Props) {
  const { format } = useCurrency();
  const panelRef = useRef<HTMLDivElement>(null);
  const [catalog, setCatalog] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setReduce(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    productService
      .getAll({ page: 1, pageSize: 48 })
      .then((raw) => {
        if (!cancelled) setCatalog(asList(raw));
      })
      .catch(() => {
        if (!cancelled) setCatalog([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const categories: CategoryTile[] = useMemo(() => {
    const keyOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '');
    const map = new Map<string, CategoryTile>();
    for (const p of catalog) {
      const name = (p.category || '').trim();
      if (!name || /^uncategorized$/i.test(name)) continue;
      const key = keyOf(name);
      if (!key) continue;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
        if (name.length > existing.name.length || (name.includes(' ') && !existing.name.includes(' '))) {
          existing.name = name;
        }
        if (!existing.imageUrl) {
          existing.imageUrl = p.images?.[0] || p.imageUrl || null;
        }
      } else {
        map.set(key, {
          name,
          count: 1,
          imageUrl: p.images?.[0] || p.imageUrl || null,
        });
      }
    }
    return [...map.values()].sort((a, b) => b.count - a.count).slice(0, 10);
  }, [catalog]);

  const featured = useMemo(
    () => catalog.filter((p) => p.isBestSeller || p.isFeatured).slice(0, 3),
    [catalog]
  );

  if (!open) return null;

  return (
    <div
      className={`shop-mega absolute left-1/2 top-full z-40 w-[min(920px,92vw)] -translate-x-1/2 pt-3 ${className}`}
      onMouseEnter={onKeepOpen}
      onMouseLeave={onClose}
    >
      <div
        ref={panelRef}
        className="shop-mega__panel relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white/95 shadow-[0_28px_60px_-28px_rgba(15,23,42,0.45)] backdrop-blur-xl"
        onMouseMove={(e) => {
          if (reduce) return;
          const el = panelRef.current;
          if (!el) return;
          const rect = el.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
          const y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
          setParallax({ x, y });
        }}
        onMouseLeave={() => setParallax({ x: 0, y: 0 })}
      >
        <div
          className="shop-mega__orb shop-mega__orb--a pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full bg-teal-400/20 blur-3xl"
          style={{
            transform: reduce
              ? undefined
              : `translate3d(${parallax.x * -18}px, ${parallax.y * -14}px, 0)`,
          }}
          aria-hidden
        />
        <div
          className="shop-mega__orb shop-mega__orb--b pointer-events-none absolute -bottom-24 -right-10 h-64 w-64 rounded-full bg-amber-300/15 blur-3xl"
          style={{
            transform: reduce
              ? undefined
              : `translate3d(${parallax.x * 22}px, ${parallax.y * 16}px, 0)`,
          }}
          aria-hidden
        />

        {/* minmax(0,…) so Featured long titles cannot crush the category column */}
        <div className="relative grid gap-6 p-5 sm:grid-cols-[minmax(0,1.35fr)_minmax(0,0.85fr)] sm:p-6">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-teal-800/70">
              Shop by category
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {loading && categories.length === 0
                ? Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-[6.5rem] shimmer rounded-2xl" />
                  ))
                : categories.map((c) => (
                    <Link
                      key={c.name}
                      href={`/products?category=${encodeURIComponent(c.name)}`}
                      onClick={onClose}
                      className="group flex min-w-0 flex-col gap-1.5 rounded-2xl border border-slate-200/80 bg-white/90 p-2.5 transition hover:border-teal-600/35 hover:shadow-sm"
                    >
                      <span className="relative mx-auto aspect-square w-full max-w-[4.5rem] overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200/80">
                        {c.imageUrl ? (
                          <ProductImage
                            src={c.imageUrl}
                            alt=""
                            className="object-contain p-0.5"
                            sizes={IMAGE_SIZES.cartThumb}
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-sm font-bold text-teal-800/70">
                            {initials(c.name)}
                          </span>
                        )}
                      </span>
                      <span className="min-w-0 text-center">
                        <span className="block break-words text-[12px] font-semibold leading-snug text-slate-900 group-hover:text-teal-800 sm:text-[13px]">
                          {c.name}
                        </span>
                        <span className="mt-0.5 block text-[11px] tabular-nums text-slate-500">
                          {c.count} items
                        </span>
                      </span>
                    </Link>
                  ))}
            </div>
            <Link
              href="/products"
              onClick={onClose}
              className="mt-3 inline-flex text-sm font-semibold text-teal-800 hover:underline"
            >
              View all products →
            </Link>
          </div>

          <div
            style={{
              transform: reduce
                ? undefined
                : `translate3d(${parallax.x * 8}px, ${parallax.y * 6}px, 0)`,
            }}
            className="min-w-0 rounded-2xl border border-teal-700/10 bg-gradient-to-br from-teal-50/80 to-white p-4"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-teal-800/70">
              Featured
            </p>
            <ul className="mt-3 space-y-2.5">
              {(featured.length > 0 ? featured : catalog.slice(0, 3)).map((p) => (
                <li key={p.id} className="min-w-0">
                  <Link
                    href={productHref(p)}
                    onClick={onClose}
                    className="flex min-w-0 items-center gap-3 rounded-xl px-1 py-1 transition hover:bg-white/80"
                  >
                    <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                      {(p.images?.[0] || p.imageUrl) && (
                        <ProductImage
                          src={p.images?.[0] || p.imageUrl}
                          alt=""
                          className="object-contain p-0.5"
                          sizes={IMAGE_SIZES.cartThumb}
                        />
                      )}
                    </span>
                    <span className="min-w-0 flex-1 overflow-hidden">
                      <span className="block truncate text-sm font-semibold text-slate-900">
                        {p.name}
                      </span>
                      <span className="text-xs tabular-nums text-teal-800">
                        {format(p.salePrice ?? p.price)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
              {catalog.length === 0 && !loading && (
                <li className="text-sm text-slate-500">No products yet.</li>
              )}
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href="/best-sellers"
                onClick={onClose}
                className="rounded-full bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Best sellers
              </Link>
              <Link
                href="/new-arrivals"
                onClick={onClose}
                className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                New arrivals
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
