import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ProductImage } from '@/components/ProductImage';
import { conversionService, ProductUpsell } from '@/services/conversionService';
import { useCart } from '@/context/CartContext';
import { productService } from '@/services/productService';
import { toDefaultCartPayload } from '@/services/productCustomizationService';
import { notificationService } from '@/services/notificationService';
import { useCurrency } from '@/context/CurrencyContext';

type Props = {
  productIds: string[];
  compact?: boolean;
};

export function CartUpsells({ productIds, compact }: Props) {
  const { format } = useCurrency();
  const { addItem } = useCart();
  const [upsells, setUpsells] = useState<ProductUpsell[]>([]);

  useEffect(() => {
    if (!productIds.length) {
      setUpsells([]);
      return;
    }
    let cancelled = false;
    conversionService
      .listUpsellsForCart(productIds, 3)
      .then((rows) => {
        if (!cancelled) setUpsells(rows);
      })
      .catch(() => {
        if (!cancelled) setUpsells([]);
      });
    return () => {
      cancelled = true;
    };
  }, [productIds.join(',')]);

  if (!upsells.length) return null;

  return (
    <div className={compact ? 'mt-3 space-y-2' : 'mt-6 space-y-3'}>
      <p className="text-xs font-semibold uppercase tracking-wide text-foreground/50">You may also like</p>
      <ul className="space-y-2">
        {upsells.map((u) => (
          <li
            key={u.id}
            className="flex gap-3 min-w-0 items-center rounded-xl border border-slate-200/80 bg-slate-50/80 p-2"
          >
            <Link
              href={`/products/${u.targetSlug || u.targetProductId}`}
              className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-white"
            >
              <ProductImage
                src={u.targetImageUrl || ''}
                alt={u.targetName || 'Product'}
                fill
                className="object-contain p-0.5"
              />
            </Link>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground break-words line-clamp-1">{u.targetName}</p>
              {u.headline ? <p className="text-[11px] text-foreground/50">{u.headline}</p> : null}
              <p className="text-sm font-semibold tabular-nums text-button">
                {format(u.targetPrice ?? 0)}
              </p>
            </div>
            <button
              type="button"
              className="touch-manipulation shrink-0 rounded-lg bg-button px-2.5 py-1.5 text-xs font-semibold text-button-text"
              onClick={() => {
                void (async () => {
                  try {
                    const product = await productService.getById(u.targetProductId);
                    await addItem(toDefaultCartPayload(product, 1), { openDrawer: false });
                  } catch {
                    notificationService.error('Could not add item to cart');
                  }
                })();
              }}
            >
              Add
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
