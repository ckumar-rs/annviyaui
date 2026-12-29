import type { Product } from '@/services/productService';
import {
  catalogUsdToStoreInput,
  DEFAULT_CURRENCY_REGION,
  storeInputToCatalogUsd,
  type CurrencyRegion,
} from '@/lib/currency';

export const PRODUCT_CSV_COLUMNS = [
  'id',
  'sku',
  'name',
  'category',
  'brand',
  'price',
  'sale_price',
  'stock',
  'active',
  'featured',
  'new_arrival',
  'best_seller',
  'slug',
  'image_url',
] as const;

/** Columns the importer applies; everything else is informational. */
export const PRODUCT_CSV_EDITABLE = ['name', 'category', 'brand', 'price', 'sale_price', 'stock', 'active'] as const;

function escapeCell(value: unknown): string {
  const s = value == null ? '' : String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function productsToCsv(
  products: Product[],
  region: CurrencyRegion = DEFAULT_CURRENCY_REGION
): string {
  const rows = products.map((p) =>
    [
      p.id,
      p.sku ?? '',
      p.name,
      p.category,
      p.brand ?? '',
      catalogUsdToStoreInput(p.price, region),
      p.salePrice != null && p.salePrice > 0 ? catalogUsdToStoreInput(p.salePrice, region) : '',
      p.stock,
      p.isActive ?? true ? 'yes' : 'no',
      p.isFeatured ? 'yes' : 'no',
      p.isNewArrival ? 'yes' : 'no',
      p.isBestSeller ? 'yes' : 'no',
      p.slug ?? '',
      p.imageUrl ?? '',
    ]
      .map(escapeCell)
      .join(',')
  );
  return [PRODUCT_CSV_COLUMNS.join(','), ...rows].join('\r\n');
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** RFC 4180-style parser (quoted fields, escaped quotes, CRLF). */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const src = text.replace(/^\uFEFF/, '');

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  const nonEmpty = rows.filter((r) => r.some((c) => c.trim() !== ''));
  if (nonEmpty.length === 0) return [];
  const headers = nonEmpty[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, '_'));
  return nonEmpty.slice(1).map((r) => {
    const record: Record<string, string> = {};
    headers.forEach((h, idx) => {
      record[h] = (r[idx] ?? '').trim();
    });
    return record;
  });
}

export function parseCsvBool(value: string | undefined): boolean | undefined {
  const v = (value ?? '').trim().toLowerCase();
  if (['yes', 'y', 'true', '1', 'active'].includes(v)) return true;
  if (['no', 'n', 'false', '0', 'inactive'].includes(v)) return false;
  return undefined;
}

export interface ProductCsvChange {
  product: Product;
  changes: {
    name?: string;
    category?: string;
    brand?: string | null;
    price?: number;
    salePrice?: number;
    clearSalePrice?: boolean;
    stock?: number;
    isActive?: boolean;
  };
  summary: string[];
}

/**
 * Match CSV rows to products by id, then SKU, and diff the editable columns.
 * Rows that match nothing or change nothing are reported, not applied.
 */
export function diffProductCsv(
  records: Record<string, string>[],
  products: Product[],
  region: CurrencyRegion = DEFAULT_CURRENCY_REGION
): { changes: ProductCsvChange[]; unmatched: number; errors: string[] } {
  const byId = new Map(products.map((p) => [p.id.toLowerCase(), p]));
  const bySku = new Map(
    products.filter((p) => p.sku).map((p) => [String(p.sku).trim().toLowerCase(), p])
  );
  const changes: ProductCsvChange[] = [];
  const errors: string[] = [];
  let unmatched = 0;

  records.forEach((r, idx) => {
    const line = idx + 2;
    const product =
      (r.id && byId.get(r.id.toLowerCase())) || (r.sku && bySku.get(r.sku.toLowerCase())) || undefined;
    if (!product) {
      unmatched++;
      return;
    }

    const c: ProductCsvChange['changes'] = {};
    const summary: string[] = [];

    if (r.name !== undefined && r.name !== '' && r.name !== product.name) {
      c.name = r.name;
      summary.push('name');
    }
    if (r.category !== undefined && r.category !== '' && r.category !== product.category) {
      c.category = r.category;
      summary.push(`category → ${r.category}`);
    }
    if (r.brand !== undefined && r.brand !== (product.brand ?? '')) {
      c.brand = r.brand;
      summary.push('brand');
    }

    let price = product.price;
    if (r.price !== undefined && r.price !== '') {
      const storePrice = Number(r.price);
      const v = storeInputToCatalogUsd(storePrice, region);
      if (!Number.isFinite(storePrice) || storePrice <= 0 || v == null || v <= 0) {
        errors.push(`Row ${line}: invalid price "${r.price}"`);
        return;
      }
      if (Math.abs(v - product.price) >= 0.005) {
        c.price = v;
        price = v;
        summary.push(`price ${catalogUsdToStoreInput(product.price, region)} → ${r.price}`);
      }
    }

    if (r.sale_price !== undefined) {
      const current = product.salePrice != null && product.salePrice > 0 ? product.salePrice : null;
      if (r.sale_price === '') {
        if (current != null) {
          c.clearSalePrice = true;
          summary.push('sale cleared');
        }
      } else {
        const storeSale = Number(r.sale_price);
        const v = storeInputToCatalogUsd(storeSale, region);
        if (!Number.isFinite(storeSale) || storeSale <= 0 || v == null || v <= 0 || v >= price) {
          errors.push(`Row ${line}: sale price must be above 0 and below the regular price`);
          return;
        }
        if (current == null || Math.abs(v - current) >= 0.005) {
          c.salePrice = v;
          summary.push(`sale → ${r.sale_price}`);
        }
      }
    }

    if (r.stock !== undefined && r.stock !== '') {
      const v = Number(r.stock);
      if (!Number.isInteger(v) || v < 0) {
        errors.push(`Row ${line}: invalid stock "${r.stock}"`);
        return;
      }
      if (v !== product.stock) {
        c.stock = v;
        summary.push(`stock ${product.stock} → ${v}`);
      }
    }

    const active = parseCsvBool(r.active);
    if (active !== undefined && active !== (product.isActive ?? true)) {
      c.isActive = active;
      summary.push(active ? 'activated' : 'deactivated');
    }

    if (summary.length > 0) changes.push({ product, changes: c, summary });
  });

  return { changes, unmatched, errors };
}
