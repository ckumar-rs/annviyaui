import { adminInputClassName } from '@/lib/adminFormStyles';
import type { ProductVariantOption } from '@/services/productService';
import { useCurrency } from '@/context/CurrencyContext';
import { catalogUsdToStoreInput, storeInputToCatalogUsd } from '@/lib/currency';

const cellInput = `${adminInputClassName} !py-1.5 text-sm`;

function comboKey(color?: string | null, size?: string | null) {
  return `${(color ?? '').trim().toLowerCase()}|${(size ?? '').trim().toLowerCase()}`;
}

/** Every color × size combination, keeping prices/stock/SKUs already entered for matching rows. */
export function generateVariantRows(
  colors: string[],
  sizes: string[],
  existing: ProductVariantOption[]
): ProductVariantOption[] {
  const colorList: (string | null)[] = colors.length ? colors : [null];
  const sizeList: (string | null)[] = sizes.length ? sizes : [null];
  if (!colors.length && !sizes.length) return [];
  const byKey = new Map(existing.map((v) => [comboKey(v.color, v.size), v]));
  const rows: ProductVariantOption[] = [];
  for (const color of colorList) {
    for (const size of sizeList) {
      const prev = byKey.get(comboKey(color, size));
      rows.push(prev ? { ...prev, color, size } : { color, size, price: null, salePrice: null, stock: 0, sku: null, isActive: true });
    }
  }
  return rows;
}

export function validateVariantRows(rows: ProductVariantOption[]): string | null {
  const skus = new Set<string>();
  for (const v of rows) {
    const label = [v.color, v.size].filter(Boolean).join(' / ');
    if (v.price != null && v.price <= 0) return `${label}: price must be above 0`;
    if (v.salePrice != null) {
      if (v.price == null) return `${label}: set a price before a sale price`;
      if (v.salePrice <= 0 || v.salePrice >= v.price) return `${label}: sale price must be below its price`;
    }
    if (!Number.isInteger(v.stock) || v.stock < 0) return `${label}: stock must be a whole number`;
    const sku = v.sku?.trim().toLowerCase();
    if (sku) {
      if (skus.has(sku)) return `Duplicate variant SKU: ${v.sku}`;
      skus.add(sku);
    }
    const barcode = v.barcode?.trim().toLowerCase();
    if (barcode) {
      if (skus.has(`bc:${barcode}`)) return `Duplicate variant barcode: ${v.barcode}`;
      skus.add(`bc:${barcode}`);
    }
  }
  return null;
}

export function ProductVariantMatrix({
  colors,
  sizes,
  rows,
  onChange,
  basePrice,
}: {
  colors: string[];
  sizes: string[];
  rows: ProductVariantOption[];
  onChange: (rows: ProductVariantOption[]) => void;
  basePrice: number;
}) {
  const { format, region, code } = useCurrency();
  const update = (index: number, patch: Partial<ProductVariantOption>) =>
    onChange(rows.map((r, i) => (i === index ? { ...r, ...patch } : r)));

  const totalStock = rows.filter((r) => r.isActive !== false).reduce((s, r) => s + (Number(r.stock) || 0), 0);
  const canGenerate = colors.length > 0 || sizes.length > 0;

  const parseMoney = (v: string) => {
    if (v.trim() === '') return null;
    return storeInputToCatalogUsd(v, region) ?? null;
  };
  const storeMoney = (usd?: number | null) =>
    usd == null ? '' : catalogUsdToStoreInput(usd, region);

  return (
    <section className="mt-8 rounded-2xl border border-foreground/10 bg-contrast p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-bold text-foreground">Variant pricing and stock</h3>
          <p className="text-xs text-foreground/50 mt-0.5">
            Give each color and size its own price, stock and SKU. Blank price uses the product price
            {basePrice > 0 ? ` (${format(basePrice)})` : ''}. With variants, product stock is the total of active variants.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            disabled={!canGenerate}
            onClick={() => onChange(generateVariantRows(colors, sizes, rows))}
            className="touch-manipulation rounded-lg border border-foreground/20 px-3 py-2 text-sm font-semibold text-foreground hover:bg-foreground/5 disabled:opacity-40"
          >
            {rows.length ? 'Sync with colors and sizes' : 'Create variants'}
          </button>
          {rows.length ? (
            <button
              type="button"
              onClick={() => onChange([])}
              className="touch-manipulation rounded-lg border border-red-400/40 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-500/10"
            >
              Remove variants
            </button>
          ) : null}
        </div>
      </div>

      {!canGenerate && !rows.length ? (
        <p className="mt-3 text-sm text-foreground/60">Add at least one color or size above to create variants.</p>
      ) : null}

      {rows.length ? (
        <>
          <p className="mt-3 text-sm text-foreground/70">
            {rows.length} variants · {totalStock} units in stock
          </p>
          <div className="mt-3 space-y-3 md:hidden">
            {rows.map((r, i) => (
              <div key={comboKey(r.color, r.size)} className="rounded-xl border border-foreground/10 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-foreground break-words">{[r.color, r.size].filter(Boolean).join(' / ')}</p>
                  <label className="inline-flex items-center gap-1.5 text-xs text-foreground/70">
                    <input type="checkbox" checked={r.isActive !== false} onChange={(e) => update(i, { isActive: e.target.checked })} />
                    Active
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" min="0" step="0.01" inputMode="decimal" placeholder="Price" aria-label="Price" value={storeMoney(r.price)} onChange={(e) => update(i, { price: parseMoney(e.target.value) })} className={cellInput} />
                  <input type="number" min="0" step="0.01" inputMode="decimal" placeholder="Sale" aria-label="Sale price" value={storeMoney(r.salePrice)} onChange={(e) => update(i, { salePrice: parseMoney(e.target.value) })} className={cellInput} />
                  <input type="number" min="0" step="1" inputMode="numeric" placeholder="Stock" aria-label="Stock" value={r.stock} onChange={(e) => update(i, { stock: Math.max(0, parseInt(e.target.value || '0', 10)) })} className={cellInput} />
                  <input type="text" placeholder="SKU" aria-label="SKU" value={r.sku ?? ''} onChange={(e) => update(i, { sku: e.target.value })} className={`${cellInput} font-mono`} />
                  <input type="text" placeholder="Barcode" aria-label="Barcode" value={r.barcode ?? ''} onChange={(e) => update(i, { barcode: e.target.value })} className={`${cellInput} font-mono`} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 hidden md:block overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-foreground/50">
                  <th className="py-2 pr-3">Variant</th>
                  <th className="py-2 pr-3 w-28">Price ({code})</th>
                  <th className="py-2 pr-3 w-28">Sale ({code})</th>
                  <th className="py-2 pr-3 w-24">Stock</th>
                  <th className="py-2 pr-3">SKU</th>
                  <th className="py-2 pr-3">Barcode</th>
                  <th className="py-2 w-16">Active</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={comboKey(r.color, r.size)} className="border-t border-foreground/10">
                    <td className="py-2 pr-3 font-medium text-foreground">{[r.color, r.size].filter(Boolean).join(' / ')}</td>
                    <td className="py-2 pr-3"><input type="number" min="0" step="0.01" placeholder={basePrice > 0 ? catalogUsdToStoreInput(basePrice, region) : ''} value={storeMoney(r.price)} onChange={(e) => update(i, { price: parseMoney(e.target.value) })} className={cellInput} /></td>
                    <td className="py-2 pr-3"><input type="number" min="0" step="0.01" value={storeMoney(r.salePrice)} onChange={(e) => update(i, { salePrice: parseMoney(e.target.value) })} className={cellInput} /></td>
                    <td className="py-2 pr-3"><input type="number" min="0" step="1" value={r.stock} onChange={(e) => update(i, { stock: Math.max(0, parseInt(e.target.value || '0', 10)) })} className={cellInput} /></td>
                    <td className="py-2 pr-3"><input type="text" value={r.sku ?? ''} onChange={(e) => update(i, { sku: e.target.value })} className={`${cellInput} font-mono`} /></td>
                    <td className="py-2 pr-3"><input type="text" value={r.barcode ?? ''} onChange={(e) => update(i, { barcode: e.target.value })} className={`${cellInput} font-mono`} /></td>
                    <td className="py-2"><input type="checkbox" checked={r.isActive !== false} onChange={(e) => update(i, { isActive: e.target.checked })} className="w-4 h-4" aria-label="Active" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </section>
  );
}
