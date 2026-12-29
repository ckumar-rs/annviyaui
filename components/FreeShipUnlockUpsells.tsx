import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ProductImage } from '@/components/ProductImage';
import { productService, type Product } from '@/services/productService';
import { useCart } from '@/context/CartContext';
import { FREE_SHIPPING_THRESHOLD_USD, freeShippingRemaining } from '@/lib/freeShipping';
import { productHref } from '@/lib/productRoutes';
import { resolveProductUnitPrice, toDefaultCartPayload } from '@/services/productCustomizationService';
import { storeSettingsService } from '@/services/storeSettingsService';
import { useCurrency } from '@/context/CurrencyContext';

type Props = {
  excludeProductIds: string[];
  subtotal: number;
  compact?: boolean;
  className?: string;
};

/** One-tap adds that close the free-shipping gap. */
export function FreeShipUnlockUpsells({
  excludeProductIds,
  subtotal,
  compact,
  className = '',
}: Props) {
  const { format } = useCurrency();
  const { addItem } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [threshold, setThreshold] = useState(FREE_SHIPPING_THRESHOLD_USD);
  const remaining = freeShippingRemaining(subtotal, threshold);

  useEffect(() => {
    storeSettingsService
      .getShipping()
      .then((s) => {
        if (typeof s.freeShippingThresholdUsd === 'number') {
          setThreshold(s.freeShippingThresholdUsd);
        }
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (remaining <= 0) {
      setProducts([]);
      return;
    }
    let cancelled = false;
    productService
      .getAll({ page: 1, pageSize: 24 })
      .then((res) => {
        const list = Array.isArray(res) ? res : res.products;
        if (!cancelled) setProducts(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (!cancelled) setProducts([]);
      });
    return () => {
      cancelled = true;
    };
  }, [remaining]);

  const picks = useMemo(() => {
    if (remaining <= 0) return [];
    const excluded = new Set(excludeProductIds);
    return products
      .filter((p) => p.stock > 0 && !excluded.has(p.id))
      .map((p) => {
        const price = resolveProductUnitPrice(p, p.colors?.[0]);
        const overshoot = Math.max(0, price - remaining);
        const shortfall = Math.max(0, remaining - price);
        const score = shortfall * 2 + overshoot;
        return { p, price, score, unlocks: price >= remaining };
      })
      .sort((a, b) => a.score - b.score || a.price - b.price)
      .slice(0, 3);
  }, [products, excludeProductIds, remaining]);

  if (remaining <= 0 || picks.length === 0) return null;

  return (
    <div className={`${compact ? 'mt-3 space-y-2' : 'mt-4 space-y-3'} ${className}`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">
        Add {format(remaining)} more for free shipping
      </p>
      <ul className="space-y-2">
        {picks.map(({ p, price, unlocks }) => (
          <li
            key={p.id}
            className="flex min-w-0 items-center gap-3 rounded-xl border border-teal-700/20 bg-teal-50/50 p-2"
          >
            <Link
              href={productHref(p)}
              className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-white"
            >
              <ProductImage
                src={p.images?.[0] || p.imageUrl || ''}
                alt={p.name}
                fill
                className="object-contain p-0.5"
              />
            </Link>
            <div className="min-w-0 flex-1">
              <p className="line-clamp-1 text-sm font-medium text-slate-900 break-words">{p.name}</p>
              <p className="text-sm font-semibold tabular-nums text-teal-900">{format(price)}</p>
              <p className="text-[11px] text-teal-800/80">
                {unlocks
                  ? `Unlocks free shipping (${format(threshold)}+)`
                  : `Leaves ${format(remaining - price)} to go`}
              </p>
            </div>
            <button
              type="button"
              className="touch-manipulation shrink-0 rounded-lg bg-teal-700 px-2.5 py-1.5 text-xs font-semibold text-white"
              onClick={() =>
                void addItem(toDefaultCartPayload(p, 1), { openDrawer: false })
              }
            >
              Add
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
