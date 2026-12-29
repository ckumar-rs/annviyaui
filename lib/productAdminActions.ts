import { productService, Product } from '@/services/productService';

/** Copy a product as an inactive draft (SKU cleared — SKUs are unique). */
export async function duplicateProduct(source: Product): Promise<Product> {
  const full = await productService.getById(source.id, { includeHiddenCategories: true });
  const images = full.images && full.images.length > 0 ? full.images : [full.imageUrl].filter(Boolean);
  const sale = full.salePrice != null && full.salePrice > 0 && full.salePrice < full.price ? full.salePrice : undefined;

  return productService.create({
    name: `${full.name} (Copy)`.slice(0, 255),
    description: full.description || full.name,
    price: full.price,
    salePrice: sale,
    imageUrl: images[0] || '',
    images,
    category: full.category,
    brand: full.brand ?? null,
    sku: null,
    stock: full.stock,
    colors: full.colors || [],
    sizes: (full.sizes || []).map(String),
    colorImages: full.colorImages || {},
    colorHex: full.colorHex || {},
    customizationType: full.customizationType ?? null,
    colorSurcharge: full.colorSurcharge ?? 0,
    noSurchargeColors: full.noSurchargeColors || [],
    customizationPolicy: full.customizationPolicy ?? null,
    imageObjectPosition: full.imageObjectPosition ?? null,
    isNewArrival: false,
    isBestSeller: false,
    isFeatured: false,
    isActive: false,
  });
}

/** Run async jobs with a small concurrency cap; returns failures. */
export async function runLimited<T>(
  items: T[],
  limit: number,
  job: (item: T) => Promise<void>,
  onProgress?: (done: number) => void
): Promise<{ item: T; error: unknown }[]> {
  const failures: { item: T; error: unknown }[] = [];
  let next = 0;
  let done = 0;
  const worker = async () => {
    while (next < items.length) {
      const item = items[next++];
      try {
        await job(item);
      } catch (error) {
        failures.push({ item, error });
      }
      done++;
      onProgress?.(done);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return failures;
}
