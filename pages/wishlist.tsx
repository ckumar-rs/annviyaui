import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Layout } from '@/components/Layout';
import { SEO } from '@/components/SEO';
import { EmptyState } from '@/components/EmptyState';
import { getWishlist, toggleWishlist, type WishlistEntry } from '@/lib/wishlist';
import { productHref } from '@/lib/productRoutes';
import { ProductImage } from '@/components/ProductImage';
import { IMAGE_SIZES } from '@/lib/imageSizes';
import { useStoreBrand, brandPageTitle } from '@/context/StoreBrandContext';
import { useCurrency } from '@/context/CurrencyContext';
import { productService } from '@/services/productService';

export default function WishlistPage() {
  const { format } = useCurrency();
  const { storeName } = useStoreBrand();
  const [items, setItems] = useState<WishlistEntry[]>([]);

  const refresh = () => setItems(getWishlist());

  useEffect(() => {
    refresh();
    const onCustom = () => refresh();
    window.addEventListener('storepilot:wishlist', onCustom);
    return () => window.removeEventListener('storepilot:wishlist', onCustom);
  }, []);

  useEffect(() => {
    const cached = getWishlist();
    if (cached.length === 0) return;
    let cancelled = false;
    Promise.all(
      cached.map(async (item) => {
        try {
          const live = await productService.getById(item.id);
          return { ...item, name: live.name, price: live.price, salePrice: live.salePrice };
        } catch {
          return item;
        }
      })
    ).then((next) => {
      if (!cancelled) setItems(next);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <SEO title={brandPageTitle('Wishlist', storeName)} description={storeName ? `Saved products on ${storeName}.` : 'Saved products.'} noindex nofollow />
      <Layout>
        <section className="page-shell py-10 sm:py-14">
          <div className="mb-8">
            <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Wishlist
            </h1>
            <p className="mt-2 text-slate-500">
              {items.length === 0
                ? 'Save products from cards or product pages to find them later.'
                : `${items.length} saved ${items.length === 1 ? 'item' : 'items'}`}
            </p>
          </div>

          {items.length === 0 ? (
            <EmptyState
              variant="wishlist"
              title="Nothing saved yet"
              description="Tap the heart on product cards or PDPs to build a list you can come back to."
              action={{ label: 'Browse best sellers', href: '/best-sellers' }}
              secondaryAction={{ label: 'See best sellers', href: '/best-sellers' }}
            />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex gap-3 overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"
                >
                  <Link
                    href={productHref({ id: item.id, slug: item.slug })}
                    className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-50"
                  >
                    <ProductImage
                      src={item.imageUrl || ''}
                      alt={item.name}
                      sizes={IMAGE_SIZES.productCardCompact}
                      className="h-full w-full object-contain p-1"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={productHref({ id: item.id, slug: item.slug })}
                      className="line-clamp-2 text-sm font-semibold text-slate-900 hover:text-teal-800"
                    >
                      {item.name}
                    </Link>
                    {item.category && (
                      <p className="mt-0.5 text-xs text-slate-500">{item.category}</p>
                    )}
                    <p className="mt-1 text-base font-bold tabular-nums text-teal-700">
                      {format(Number(item.salePrice ?? item.price ?? 0))}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        toggleWishlist(item);
                        refresh();
                      }}
                      className="mt-2 text-xs font-semibold text-slate-500 hover:text-teal-800"
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </Layout>
    </>
  );
}
