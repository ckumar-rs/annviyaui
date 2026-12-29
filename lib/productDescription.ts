/**
 * Product details are stored in DB as either:
 * - plain text string, or
 * - JSON: { about?, highlights?, compatibility?, sections?, text? }
 * Frontend only displays — no regex parsing of marketing copy.
 */

import { formatMoney, type CurrencyRegion } from '@/lib/currency';

export type ProductDetailsJson = {
  about?: string;
  highlights?: string[];
  compatibility?: string;
  sections?: { title: string; body: string }[];
  text?: string;
};

export type ProductSpecRow = { label: string; value: string };

export type ProductDetailsContent = {
  /** Structured JSON from DB when present */
  json: ProductDetailsJson | null;
  /** Plain description when not JSON */
  text: string | null;
  /** Specs from structured product columns only */
  specs: ProductSpecRow[];
};

function tryParseDetailsJson(raw: string): ProductDetailsJson | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('{')) return null;
  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return parsed as ProductDetailsJson;
  } catch {
    return null;
  }
}

/** Return description for cards/SEO — plain text or JSON.about/text/first highlight. */
export function displayProductDescription(description?: string | null): string | null {
  const raw = description?.trim();
  if (!raw) return null;
  const json = tryParseDetailsJson(raw);
  if (json) {
    return (
      json.about?.trim() ||
      json.text?.trim() ||
      json.highlights?.[0]?.trim() ||
      json.sections?.[0]?.body?.trim() ||
      null
    );
  }
  return raw;
}

/** Build PDP content from DB fields only (JSON description + column specs). */
export function buildProductDetails(
  description: string | null | undefined,
  product?: {
    name?: string;
    category?: string;
    subcategory?: string | null;
    sku?: string | null;
    sizes?: string[] | null;
    availableQuantity?: number;
    stock?: number;
  }
): ProductDetailsContent {
  const raw = description?.trim() ?? '';
  const json = raw ? tryParseDetailsJson(raw) : null;
  const text = json ? null : raw || null;

  const specs: ProductSpecRow[] = [];
  if (product?.category) specs.push({ label: 'Category', value: product.category });
  if (product?.subcategory) specs.push({ label: 'Subcategory', value: product.subcategory });
  if (product?.sku) specs.push({ label: 'SKU', value: product.sku });
  if (product?.sizes?.length) {
    specs.push({ label: 'Sizes', value: product.sizes.join(', ') });
  }
  if (json?.compatibility?.trim()) {
    specs.push({ label: 'Compatible with', value: json.compatibility.trim() });
  }
  const stock = product?.stock ?? product?.availableQuantity;
  if (typeof stock === 'number') {
    specs.push({ label: 'Availability', value: stock > 0 ? `In stock (${stock})` : 'Out of stock' });
  }

  return { json, text, specs };
}

export function productDescriptionForSeo(
  product: {
    name: string;
    category?: string;
    description?: string | null;
    price?: number;
  },
  region?: CurrencyRegion
): string {
  const text = displayProductDescription(product.description);
  const category = product.category?.trim();
  let base = text?.trim()
    ? text.trim()
    : category
      ? `Shop ${product.name} — ${category}.`
      : `Shop ${product.name}.`;
  if (typeof product.price === 'number' && product.price > 0) {
    const priceBit = `From ${formatMoney(product.price, region)}.`;
    if (!base.toLowerCase().includes(priceBit.toLowerCase().slice(0, 8))) {
      base = `${base.replace(/\s+$/, '')}${base.endsWith('.') ? '' : '.'} ${priceBit}`;
    }
  }
  // Meta descriptions truncate around 155 characters in SERPs.
  return base.slice(0, 155).trim();
}
