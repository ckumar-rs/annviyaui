import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getRecentlyViewed, type RecentProduct } from '@/lib/recentlyViewed';
import { productService } from '@/services/productService';
import { productHref } from '@/lib/productRoutes';
import { ProductImage } from '@/components/ProductImage';
import { IMAGE_SIZES } from '@/lib/imageSizes';
import { SectionHeader } from '@/components/SectionHeader';
import { Reveal } from '@/components/Reveal';
import { useCurrency } from '@/context/CurrencyContext';

type Props = {
  excludeId?: string;
  title?: string;
  className?: string;
};

/** Amazon “Continue shopping” / Flipkart recently viewed — place high on home after promo. */
export function RecentlyViewed({
  excludeId,
  title = 'Continue shopping',
  className = '',
}: Props) {
  const { format } = useCurrency();
  const [items, setItems] = useState<RecentProduct[]>([]);

  useEffect(() => {
    const cached = getRecentlyViewed(excludeId).slice(0, 8);
    setItems(cached);
    if (cached.length === 0) return;
    let cancelled = false;
    productService
      .getAll()
      .then((raw) => {
        if (cancelled) return;
        const live = Array.isArray(raw) ? raw : raw.products ?? [];
        const byId = new Map(live.map((product) => [product.id, product]));
        setItems(
          cached.flatMap((item) => {
            const product = byId.get(item.id);
            if (!product) return [];
            return [
              {
                ...item,
                name: product.name,
                price: product.price,
                salePrice: product.salePrice,
                imageUrl: product.imageUrl || item.imageUrl,
              },
            ];
          }),
        );
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [excludeId]);

  if (items.length === 0) return null;

  return (
    <Reveal className={className}>
      <section className="page-shell py-8 sm:py-10">
        <SectionHeader
          eyebrow="For you"
          title={title}
          description="Pick up where you left off"
          href="/products"
          actionLabel="See all"
          actionVariant="pill"
          className="mb-5 sm:mb-5"
        />

        <div className="rail-fade">
          <div className="scroll-rail gap-3 pb-2">
            {items.map((p, i) => {
              const href = productHref({ id: p.id, slug: p.slug });
              const price = p.salePrice ?? p.price;
              const onSale = p.salePrice != null && p.salePrice < p.price;
              return (
                <Link
                  key={p.id}
                  href={href}
                  style={{ animationDelay: `${i * 45}ms` }}
                  className="rv-tile-in pressable-tile group w-[9.5rem] shrink-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-shadow hover:border-teal-600/40 hover:shadow-md sm:w-40"
                >
                  <div className="relative aspect-square overflow-hidden bg-slate-50">
                    <ProductImage
                      src={p.imageUrl || ''}
                      alt={p.name}
                      sizes={IMAGE_SIZES.productCardCompact}
                      className="pressable-tile__media object-contain p-1.5"
                    />
                    {onSale && (
                      <span className="sale-pulse absolute left-2 top-2 rounded-full bg-teal-700 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                        Sale
                      </span>
                    )}
                  </div>
                  <div className="space-y-1 p-2.5">
                    <p className="line-clamp-2 text-xs font-semibold leading-snug text-slate-900 group-hover:text-teal-800">
                      {p.name}
                    </p>
                    <p className="text-sm font-bold tabular-nums text-teal-700">
                      {format(Number(price))}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </Reveal>
  );
}
