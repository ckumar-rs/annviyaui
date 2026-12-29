import { adminInputClassName } from '@/lib/adminFormStyles';
import { useCurrency } from '@/context/CurrencyContext';
import {
  catalogUsdToStoreInput,
  DEFAULT_CURRENCY_REGION,
  storeInputToCatalogUsd,
  type CurrencyRegion,
} from '@/lib/currency';

export interface CatalogDetailsForm {
  costPrice: string;
  weightKg: string;
  lengthCm: string;
  widthCm: string;
  heightCm: string;
  seoTitle: string;
  seoDescription: string;
  slug: string;
  /** datetime-local value in the admin's local time; empty = publish immediately. */
  publishAt: string;
}

export const emptyCatalogDetails: CatalogDetailsForm = {
  costPrice: '',
  weightKg: '',
  lengthCm: '',
  widthCm: '',
  heightCm: '',
  seoTitle: '',
  seoDescription: '',
  slug: '',
  publishAt: '',
};

const numOrEmpty = (v?: number | null) => (v != null && v > 0 ? String(v) : '');

export function catalogDetailsFromProduct(p: {
  costPrice?: number | null;
  weightKg?: number | null;
  lengthCm?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  slug?: string;
  publishAt?: string | null;
}, region: CurrencyRegion = DEFAULT_CURRENCY_REGION): CatalogDetailsForm {
  let publishAt = '';
  if (p.publishAt) {
    const d = new Date(p.publishAt);
    if (!Number.isNaN(d.getTime())) {
      const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
      publishAt = local.toISOString().slice(0, 16);
    }
  }
  return {
    costPrice: p.costPrice != null && p.costPrice > 0 ? catalogUsdToStoreInput(p.costPrice, region) : '',
    weightKg: numOrEmpty(p.weightKg),
    lengthCm: numOrEmpty(p.lengthCm),
    widthCm: numOrEmpty(p.widthCm),
    heightCm: numOrEmpty(p.heightCm),
    seoTitle: p.seoTitle ?? '',
    seoDescription: p.seoDescription ?? '',
    slug: p.slug ?? '',
    publishAt,
  };
}

/** API payload: 0 / empty string clears a stored value. */
export function catalogDetailsPayload(
  f: CatalogDetailsForm,
  opts?: { includeSlug?: boolean; region?: CurrencyRegion }
) {
  const region = opts?.region ?? DEFAULT_CURRENCY_REGION;
  const num = (v: string) => {
    const n = parseFloat(v);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };
  return {
    costPrice: storeInputToCatalogUsd(f.costPrice, region) ?? 0,
    weightKg: num(f.weightKg),
    lengthCm: num(f.lengthCm),
    widthCm: num(f.widthCm),
    heightCm: num(f.heightCm),
    seoTitle: f.seoTitle.trim(),
    seoDescription: f.seoDescription.trim(),
    ...(opts?.includeSlug && f.slug.trim() ? { slug: f.slug.trim() } : {}),
    ...(f.publishAt ? { publishAt: new Date(f.publishAt).toISOString() } : { clearPublishAt: true }),
  };
}

export function validateCatalogDetails(f: CatalogDetailsForm): string | null {
  for (const [label, v] of [
    ['Cost per item', f.costPrice],
    ['Weight', f.weightKg],
    ['Length', f.lengthCm],
    ['Width', f.widthCm],
    ['Height', f.heightCm],
  ] as const) {
    if (v.trim() !== '' && (!Number.isFinite(parseFloat(v)) || parseFloat(v) < 0)) {
      return `${label} must be a positive number`;
    }
  }
  if (f.seoTitle.length > 160) return 'SEO title must be 160 characters or fewer';
  if (f.seoDescription.length > 320) return 'SEO description must be 320 characters or fewer';
  return null;
}

export function ProductCatalogDetailsFields({
  value,
  onChange,
  sellingPrice,
  showSlug,
}: {
  value: CatalogDetailsForm;
  onChange: (next: CatalogDetailsForm) => void;
  /** Current selling price (sale price if set) used for the margin readout. */
  sellingPrice: number;
  showSlug?: boolean;
}) {
  const { format, region, code } = useCurrency();
  const set = (patch: Partial<CatalogDetailsForm>) => onChange({ ...value, ...patch });
  const cost = storeInputToCatalogUsd(value.costPrice, region) ?? 0;
  const hasMargin = cost > 0 && sellingPrice > 0;
  const profit = hasMargin ? sellingPrice - cost : 0;
  const marginPct = hasMargin ? (profit / sellingPrice) * 100 : 0;
  const publishInFuture = value.publishAt ? new Date(value.publishAt).getTime() > Date.now() : false;

  const numberField = (
    key: keyof CatalogDetailsForm,
    label: string,
    placeholder: string,
    step = '0.01'
  ) => (
    <div>
      <label className="block text-sm font-semibold text-foreground mb-2">{label}</label>
      <input
        type="number"
        inputMode="decimal"
        min="0"
        step={step}
        value={value[key]}
        onChange={(e) => set({ [key]: e.target.value } as Partial<CatalogDetailsForm>)}
        className={adminInputClassName}
        placeholder={placeholder}
      />
    </div>
  );

  return (
    <div className="space-y-8">
      <section>
        <h3 className="text-base font-bold text-foreground">Cost and margin</h3>
        <p className="text-xs text-foreground/50 mt-0.5">Only visible to store admins.</p>
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {numberField('costPrice', `Cost per item (${code})`, 'What you pay per unit')}
          <div className="rounded-xl border border-foreground/10 bg-contrast px-4 py-3">
            <p className="text-xs text-foreground/50">Profit per item</p>
            <p className={`text-lg font-semibold tabular-nums ${hasMargin && profit < 0 ? 'text-red-600' : 'text-foreground'}`}>
              {hasMargin ? format(profit) : '—'}
            </p>
          </div>
          <div className="rounded-xl border border-foreground/10 bg-contrast px-4 py-3">
            <p className="text-xs text-foreground/50">Margin</p>
            <p className={`text-lg font-semibold tabular-nums ${hasMargin && marginPct < 0 ? 'text-red-600' : 'text-foreground'}`}>
              {hasMargin ? `${marginPct.toFixed(1)}%` : '—'}
            </p>
          </div>
        </div>
      </section>

      <section>
        <h3 className="text-base font-bold text-foreground">Shipping</h3>
        <p className="text-xs text-foreground/50 mt-0.5">Used for weight-based shipping rates and packing.</p>
        <div className="mt-3 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {numberField('weightKg', 'Weight (kg)', '0.000', '0.001')}
          {numberField('lengthCm', 'Length (cm)', '0')}
          {numberField('widthCm', 'Width (cm)', '0')}
          {numberField('heightCm', 'Height (cm)', '0')}
        </div>
      </section>

      <section>
        <h3 className="text-base font-bold text-foreground">Search engine listing</h3>
        <div className="mt-3 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-foreground mb-2">
              SEO title <span className="text-xs font-normal text-foreground/50">({value.seoTitle.length}/160, blank uses the product name)</span>
            </label>
            <input
              type="text"
              maxLength={160}
              value={value.seoTitle}
              onChange={(e) => set({ seoTitle: e.target.value })}
              className={adminInputClassName}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-foreground mb-2">
              SEO description <span className="text-xs font-normal text-foreground/50">({value.seoDescription.length}/320, blank uses the description)</span>
            </label>
            <textarea
              rows={3}
              maxLength={320}
              value={value.seoDescription}
              onChange={(e) => set({ seoDescription: e.target.value })}
              className={adminInputClassName}
            />
          </div>
          {showSlug ? (
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">URL slug</label>
              <div className="flex items-center gap-2 min-w-0">
                <span className="shrink-0 text-sm text-foreground/50">/products/</span>
                <input
                  type="text"
                  value={value.slug}
                  onChange={(e) => set({ slug: e.target.value })}
                  className={`${adminInputClassName} font-mono`}
                  spellCheck={false}
                />
              </div>
              <p className="text-xs text-foreground/50 mt-1">Changing the slug changes the product link. Old links using the previous slug will stop working.</p>
            </div>
          ) : null}
        </div>
      </section>

      <section>
        <h3 className="text-base font-bold text-foreground">Scheduled publishing</h3>
        <p className="text-xs text-foreground/50 mt-0.5">
          Keep the product active but hidden from shoppers until this date and time. Leave blank to publish immediately.
        </p>
        <div className="mt-3 flex flex-col sm:flex-row sm:items-center gap-3">
          <input
            type="datetime-local"
            value={value.publishAt}
            onChange={(e) => set({ publishAt: e.target.value })}
            className={`${adminInputClassName} sm:max-w-xs`}
          />
          {value.publishAt ? (
            <button
              type="button"
              onClick={() => set({ publishAt: '' })}
              className="touch-manipulation text-sm font-semibold text-button hover:underline self-start sm:self-auto py-2"
            >
              Clear schedule
            </button>
          ) : null}
        </div>
        {publishInFuture ? (
          <p className="text-xs text-amber-600 mt-2">Shoppers will see this product from {new Date(value.publishAt).toLocaleString()}.</p>
        ) : null}
      </section>
    </div>
  );
}
