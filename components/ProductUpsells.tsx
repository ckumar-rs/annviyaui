import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ProductImage } from '@/components/ProductImage';
import { conversionService, ProductUpsell } from '@/services/conversionService';
import { useCart } from '@/context/CartContext';
import { SectionHeader } from '@/components/SectionHeader';
import { productService } from '@/services/productService';
import { toDefaultCartPayload } from '@/services/productCustomizationService';
import { notificationService } from '@/services/notificationService';
import { useCurrency } from '@/context/CurrencyContext';

export function ProductUpsells({ productId }: { productId: string }) {
  const { format } = useCurrency();
  const { addItem } = useCart();
  const [upsells, setUpsells] = useState<ProductUpsell[]>([]);

  useEffect(() => {
    if (!productId) return;
    let cancelled = false;
    conversionService
      .listUpsellsForProduct(productId, 4)
      .then((rows) => {
        if (!cancelled) setUpsells(rows);
      })
      .catch(() => {
        if (!cancelled) setUpsells([]);
      });
    return () => {
      cancelled = true;
    };
  }, [productId]);

  if (!upsells.length) return null;

  return (
    <section className="mt-10">
      <SectionHeader title="Frequently paired with" description="Hand-picked add-ons for this product" />
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {upsells.map((u) => (
          <div key={u.id} className="min-w-0">
            <Link href={`/products/${u.targetSlug || u.targetProductId}`} className="block">
              <div className="relative aspect-square overflow-hidden rounded-xl bg-white">
                <ProductImage
                  src={u.targetImageUrl || ''}
                  alt={u.targetName || 'Product'}
                  fill
                  className="object-contain p-2"
                />
              </div>
              <p className="mt-2 text-sm font-medium text-foreground break-words line-clamp-2">{u.targetName}</p>
              <p className="text-sm font-semibold tabular-nums text-button">{format(u.targetPrice ?? 0)}</p>
            </Link>
            <button
              type="button"
              className="mt-2 touch-manipulation w-full rounded-xl border border-foreground/20 py-2 text-xs font-semibold"
              onClick={() => {
                void (async () => {
                  try {
                    const product = await productService.getById(u.targetProductId);
                    await addItem(toDefaultCartPayload(product, 1));
                  } catch {
                    notificationService.error('Could not add item to cart');
                  }
                })();
              }}
            >
              Add to cart
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
