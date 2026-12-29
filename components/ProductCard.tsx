import React from 'react';
import Link from 'next/link';
import { Product } from '@/services/productService';
import { displayProductDescription } from '@/lib/productDescription';
import { ProductCardGallery } from '@/components/ProductCardGallery';
import { ProductPurchaseActions } from '@/components/ProductPurchaseActions';
import { ProductAudienceBadge } from '@/components/ProductAudienceBadge';
import { productHref } from '@/lib/productRoutes';
import { PriceWithTaxNote } from '@/components/PriceWithTaxNote';
import { ColorSwatches } from '@/components/ColorSwatches';
import { WishlistButton } from '@/components/WishlistButton';
import { useCurrency } from '@/context/CurrencyContext';

interface ProductCardProps {
  product: Product;
  compact?: boolean;
  href?: string;
  /** Set false on admin pages — storefront tiles always show purchase actions. */
  showPurchaseActions?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  compact = false,
  href,
  showPurchaseActions = true,
}) => {
  const { format } = useCurrency();
  const linkHref = href ?? productHref(product);
  const cardDescription = displayProductDescription(product.description);
  const discountPct =
    product.salePrice && product.price > product.salePrice
      ? Math.round(((product.price - product.salePrice) / product.price) * 100)
      : 0;
  const inStock = (product.stock ?? 0) > 0;
  const lowStock = inStock && product.stock > 0 && product.stock <= 5;

  // Cap corner chips at 2 (sale > best seller > new) — storefront UX skill
  const cornerBadges: { key: string; className: string; label: string }[] = [];
      if (discountPct >= 5) {
    cornerBadges.push({
      key: 'sale',
      className:
        'sale-pulse w-fit rounded-md bg-teal-700 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm',
      label: `${discountPct}% off`,
    });
  }
  if (product.isBestSeller) {
    cornerBadges.push({
      key: 'best',
      className:
        'w-fit rounded-md bg-amber-500/95 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm',
      label: 'Best seller',
    });
  }
  if (product.isNewArrival) {
    cornerBadges.push({
      key: 'new',
      className:
        'w-fit rounded-md bg-white/95 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-teal-800 shadow-sm ring-1 ring-teal-700/20',
      label: 'New',
    });
  }
  const visibleCornerBadges = cornerBadges.slice(0, 2);

  return (
    <div
      data-product-card
      className={`group relative flex h-full w-full min-w-0 flex-col overflow-hidden border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-300 hover:-translate-y-1 hover:border-teal-600/35 hover:shadow-[0_12px_28px_-12px_rgba(26,67,52,0.28)] active:scale-[0.985] ${
        compact ? 'rounded-xl' : 'rounded-2xl'
      }`}
    >
      <div className="relative shrink-0 w-full min-w-0 overflow-hidden bg-white">
        <Link href={linkHref} className="block focus-visible:outline-none">
          <ProductCardGallery product={product} compact={compact} />
          <span className="pointer-events-none absolute inset-x-3 bottom-3 z-20 hidden translate-y-2 items-center justify-center rounded-full bg-white/95 px-3 py-2 text-xs font-semibold text-slate-900 opacity-0 shadow-md ring-1 ring-slate-200/80 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 sm:flex">
            Quick look
          </span>
        </Link>

        {/* Badges — max 2 corner chips */}
        {visibleCornerBadges.length > 0 && (
          <div className="pointer-events-none absolute left-2 top-2 z-20 flex max-w-[70%] flex-col gap-1">
            {visibleCornerBadges.map((b) => (
              <span key={b.key} className={b.className}>
                {b.label}
              </span>
            ))}
          </div>
        )}

        <WishlistButton
          product={product}
          size="sm"
          className="absolute right-2 top-2 z-20 opacity-100"
        />
      </div>

      <div className={`relative z-10 flex min-w-0 flex-1 flex-col ${compact ? 'p-3.5 pt-2.5' : 'p-5'}`}>
        <Link href={linkHref} className="block min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-block rounded-md border border-slate-200 bg-slate-100 font-semibold text-slate-700 ${
                compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
              }`}
            >
              {product.category}
            </span>
            <ProductAudienceBadge product={product} compact={compact} />
            {!inStock && (
              <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                Sold out
              </span>
            )}
            {lowStock && (
              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-amber-200">
                Only {product.stock} left
              </span>
            )}
          </div>

          <h3
            className={`font-display font-bold text-slate-900 line-clamp-2 transition-colors group-hover:text-teal-700 ${
              compact ? 'text-[15px]' : 'text-lg'
            }`}
          >
            {product.name}
          </h3>

          {(product.reviewCount ?? 0) > 0 && (product.averageRating ?? 0) > 0 ? (
            <p
              className={`mt-0.5 tabular-nums text-slate-600 ${compact ? 'text-[11px]' : 'text-xs'}`}
              aria-label={`${product.averageRating} out of 5 stars, ${product.reviewCount} reviews`}
            >
              <span className="font-semibold text-amber-700">{Number(product.averageRating).toFixed(1)}</span>
              <span className="text-amber-500" aria-hidden>
                {' '}
                ★
              </span>
              <span className="text-slate-400"> ({product.reviewCount})</span>
            </p>
          ) : null}

          {!compact && cardDescription && (
            <p className="mt-1 mb-2 min-h-[2.5rem] text-sm text-slate-500 line-clamp-2">
              {cardDescription}
            </p>
          )}
        </Link>

        {(product.colors?.length ?? 0) > 0 && (
          <ColorSwatches
            colors={product.colors}
            colorHex={product.colorHex}
            size="sm"
            maxVisible={compact ? 4 : 6}
            soldOut={!inStock}
            className={compact ? 'mt-1.5' : 'mt-2'}
          />
        )}

        <div className={`mt-auto min-w-0 ${compact ? 'mt-2' : 'mt-1'}`}>
          <div className="min-w-0">
            {product.salePrice ? (
              <div className="flex flex-wrap items-baseline gap-1.5">
                <span className={`font-bold tabular-nums text-teal-700 ${compact ? 'text-lg' : 'text-2xl'}`}>
                  {format(product.salePrice)}
                </span>
                <span className={`text-slate-400 line-through ${compact ? 'text-[10px]' : 'text-sm'}`}>
                  {format(product.price)}
                </span>
              </div>
            ) : (
              <span className={`font-bold tabular-nums text-teal-700 ${compact ? 'text-lg' : 'text-2xl'}`}>
                {format(product.price)}
              </span>
            )}
            <PriceWithTaxNote unitPrice={product.salePrice ?? product.price} compact={compact} />
          </div>

          {showPurchaseActions && <ProductPurchaseActions product={product} compact={compact} />}
        </div>
      </div>
    </div>
  );
};
