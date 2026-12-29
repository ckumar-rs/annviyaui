import { useEffect, useState } from 'react';
import { conversionService, ProductBundle } from '@/services/conversionService';
import { useCart } from '@/context/CartContext';
import { SectionHeader } from '@/components/SectionHeader';
import { notificationService } from '@/services/notificationService';
import { productService } from '@/services/productService';
import { toDefaultCartPayload } from '@/services/productCustomizationService';
import { useCurrency } from '@/context/CurrencyContext';

export function BundleOffers({ limit = 3 }: { limit?: number }) {
  const { format } = useCurrency();
  const { addItem } = useCart();
  const [bundles, setBundles] = useState<ProductBundle[]>([]);

  useEffect(() => {
    let cancelled = false;
    conversionService
      .listBundles(true)
      .then((rows) => {
        if (!cancelled) setBundles(rows.slice(0, limit));
      })
      .catch(() => {
        if (!cancelled) setBundles([]);
      });
    return () => {
      cancelled = true;
    };
  }, [limit]);

  if (!bundles.length) return null;

  const addBundle = async (bundle: ProductBundle) => {
    try {
      for (const item of bundle.items) {
        // Defaults (color/size) from product catalog; keep bundle discount on unit price.
        const product = await productService.getById(item.productId);
        const payload = toDefaultCartPayload(product, item.quantity);
        await addItem(
          {
            ...payload,
            price: item.unitPrice * (1 - bundle.discountPercent / 100),
            image: payload.image || item.imageUrl || '',
            name: item.name || payload.name,
          },
          { openDrawer: false, merge: 'add' }
        );
      }
      notificationService.success(`Added “${bundle.name}” to cart`);
    } catch {
      notificationService.error('Could not add bundle');
    }
  };

  return (
    <section className="mt-10">
      <SectionHeader title="Bundles" description="Save when you buy these together" />
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
        {bundles.map((b) => (
          <div key={b.id} className="rounded-2xl border border-foreground/15 bg-primary/40 p-4 min-w-0">
            <p className="font-semibold text-foreground break-words">{b.name}</p>
            {b.description ? (
              <p className="text-sm text-foreground/60 mt-1 break-words line-clamp-2">{b.description}</p>
            ) : null}
            <p className="text-xs text-foreground/50 mt-2">{b.items.map((i) => i.name).join(' + ')}</p>
            <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm">
                <span className="line-through text-foreground/40 tabular-nums">{format(b.listTotal)}</span>{' '}
                <span className="font-bold text-button tabular-nums">{format(b.bundleTotal)}</span>
                <span className="text-xs text-emerald-600 ml-1">-{b.discountPercent}%</span>
              </p>
              <button
                type="button"
                className="touch-manipulation rounded-xl bg-button px-3 py-2 text-xs font-semibold text-button-text transition active:scale-95 hover:brightness-110"
                onClick={() => addBundle(b)}
              >
                Add bundle
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
