import Link from 'next/link';
import { ProductImage } from '@/components/ProductImage';

export type CategoryTile = {
  name: string;
  count: number;
  imageUrl?: string | null;
};

type Props = {
  categories: CategoryTile[];
  /** Wolt-style image tiles with label below; default classic text chips. */
  variant?: 'chips' | 'tiles';
};

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

/** Horizontal category rail — tile images (discovery) or chip pills (classic). */
export function ShopByCategory({ categories, variant = 'chips' }: Props) {
  if (categories.length === 0) return null;

  if (variant === 'tiles') {
    return (
      <section className="page-shell fade-in-up pt-4 pb-2 sm:pt-6 sm:pb-3">
        <div className="rail-fade">
        <div className="scroll-rail gap-4 sm:gap-5 sm:overflow-x-auto">
          {categories.map((c) => (
            <Link
              key={c.name}
              href={`/products?category=${encodeURIComponent(c.name)}`}
              className="pressable-tile touch-manipulation group flex w-[4.75rem] shrink-0 flex-col items-center gap-2 sm:w-24"
            >
              <span className="relative flex h-[4.75rem] w-[4.75rem] items-center justify-center overflow-hidden rounded-[1.35rem] bg-gradient-to-br from-teal-50 to-slate-100 ring-1 ring-slate-200/80 transition group-hover:ring-teal-500/40 sm:h-24 sm:w-24 sm:rounded-[1.5rem]">
                {c.imageUrl ? (
                  <ProductImage
                    src={c.imageUrl}
                    alt=""
                    className="pressable-tile__media object-cover"
                    sizes="96px"
                  />
                ) : (
                  <span className="font-display text-lg font-bold text-teal-800/70 sm:text-xl">
                    {initials(c.name)}
                  </span>
                )}
              </span>
              <span className="line-clamp-2 w-full text-center text-[11px] font-semibold leading-tight text-slate-800 sm:text-xs">
                {c.name}
              </span>
            </Link>
          ))}
          <Link
            href="/best-sellers"
            className="pressable-tile touch-manipulation group flex w-[4.75rem] shrink-0 flex-col items-center gap-2 sm:w-24"
          >
            <span className="pressable-tile__media flex h-[4.75rem] w-[4.75rem] items-center justify-center rounded-[1.35rem] bg-teal-700 text-white ring-1 ring-teal-800/20 transition group-hover:bg-teal-800 sm:h-24 sm:w-24 sm:rounded-[1.5rem]">
              <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.75}
                  d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                />
              </svg>
            </span>
            <span className="line-clamp-2 w-full text-center text-[11px] font-semibold leading-tight text-slate-800 sm:text-xs">
              Best sellers
            </span>
          </Link>
          <Link
            href="/new-arrivals"
            className="pressable-tile touch-manipulation group flex w-[4.75rem] shrink-0 flex-col items-center gap-2 sm:w-24"
          >
            <span className="pressable-tile__media flex h-[4.75rem] w-[4.75rem] items-center justify-center rounded-[1.35rem] bg-slate-100 text-slate-700 ring-1 ring-slate-200 transition group-hover:bg-slate-200 sm:h-24 sm:w-24 sm:rounded-[1.5rem]">
              <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.75}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </span>
            <span className="line-clamp-2 w-full text-center text-[11px] font-semibold leading-tight text-slate-800 sm:text-xs">
              New arrivals
            </span>
          </Link>
        </div>
        </div>
      </section>
    );
  }

  return (
    <section className="page-shell py-8 sm:py-10">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-teal-800/80">
            Browse
          </p>
          <h2 className="font-display text-xl font-bold text-slate-900 sm:text-2xl">
            Shop by category
          </h2>
          <p className="mt-1 text-sm text-slate-500">Jump straight into what you need</p>
        </div>
      </div>
      <div className="scroll-rail sm:flex-wrap sm:overflow-visible">
        {categories.map((c) => (
          <Link
            key={c.name}
            href={`/products?category=${encodeURIComponent(c.name)}`}
            className="touch-manipulation inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm transition-all hover:-translate-y-0.5 hover:border-teal-600/50 hover:bg-teal-50 hover:text-teal-900 hover:shadow-md"
          >
            <span>{c.name}</span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium tabular-nums text-slate-500">
              {c.count}
            </span>
          </Link>
        ))}
        <Link
          href="/best-sellers"
          className="touch-manipulation inline-flex items-center rounded-full border border-teal-700/30 bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-teal-800 hover:shadow-md"
        >
          Best sellers
        </Link>
        <Link
          href="/new-arrivals"
          className="touch-manipulation inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-800 transition-all hover:-translate-y-0.5 hover:border-teal-600/40 hover:shadow-md"
        >
          New arrivals
        </Link>
      </div>
    </section>
  );
}
