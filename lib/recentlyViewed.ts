import type { Product } from '@/services/productService';

const KEY = 'storepilot:recently-viewed';
const MAX = 12;

export type RecentProduct = {
  id: string;
  name: string;
  slug?: string;
  imageUrl?: string;
  price: number;
  salePrice?: number | null;
  category?: string;
  colors?: string[];
  colorHex?: Record<string, string>;
  stock?: number;
  viewedAt: number;
};

function read(): RecentProduct[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RecentProduct[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(entries: RecentProduct[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEY, JSON.stringify(entries.slice(0, MAX)));
}

export function getRecentlyViewed(excludeId?: string): RecentProduct[] {
  const list = read();
  return excludeId ? list.filter((p) => p.id !== excludeId) : list;
}

export function trackRecentlyViewed(product: Product): void {
  if (!product?.id) return;
  const next: RecentProduct = {
    id: product.id,
    name: product.name,
    slug: product.slug,
    imageUrl: product.imageUrl || product.images?.[0],
    price: product.price,
    salePrice: product.salePrice,
    category: product.category,
    colors: product.colors,
    colorHex: product.colorHex,
    stock: product.stock,
    viewedAt: Date.now(),
  };
  const rest = read().filter((p) => p.id !== product.id);
  write([next, ...rest]);
}
