import { Product } from '@/services/productService';

export type ProductAudience = 'women' | 'men' | 'unisex';

const WOMEN_HINTS = ['crop top', 'crop'];
const UNISEX_HINTS = [
  'wristband',
  'wrist',
  'headband',
  'arm band',
  'armband',
  'towel',
  'sock',
];

const NO_AUDIENCE_CATEGORIES = new Set([
  'electronics',
  'mobile cases',
  'food & beverage',
]);

const NO_AUDIENCE_HINTS = [
  'iphone',
  'galaxy',
  'pixel',
  'magsafe',
  'phone case',
  'backplate',
  'back panel',
  'charger',
  'cable',
  'earbuds',
  'headphone',
  'laptop',
  'tablet',
  'watch',
  'keyboard',
  'mouse',
];

function isNonApparel(product: Pick<Product, 'name' | 'category'>): boolean {
  const category = (product.category || '').trim().toLowerCase();
  if (NO_AUDIENCE_CATEGORIES.has(category)) return true;
  const blob = `${product.name} ${product.category}`.toLowerCase();
  return NO_AUDIENCE_HINTS.some((hint) => blob.includes(hint));
}

/** Apparel-only: crop tops = women's; wristbands/towels = unisex; other apparel = men's. */
export function resolveProductAudience(
  product: Pick<Product, 'name' | 'category'>
): ProductAudience | null {
  if (isNonApparel(product)) return null;

  const blob = `${product.name} ${product.category}`.toLowerCase();
  if (WOMEN_HINTS.some((hint) => blob.includes(hint))) {
    return 'women';
  }
  if (UNISEX_HINTS.some((hint) => blob.includes(hint))) {
    return 'unisex';
  }
  // Only label remaining Clothing / Accessories apparel
  const category = (product.category || '').trim().toLowerCase();
  if (category === 'clothing' || category === 'accessories' || category === 'apparel') {
    return 'men';
  }
  return null;
}

export function audienceLabel(audience: ProductAudience): string {
  switch (audience) {
    case 'women':
      return "Women's";
    case 'men':
      return "Men's";
    default:
      return 'Unisex';
  }
}

export function audienceBadgeClass(audience: ProductAudience): string {
  switch (audience) {
    case 'women':
      return 'bg-pink-50 text-pink-700 border-pink-200';
    case 'men':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
}
