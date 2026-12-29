import { CURRENCY_REGIONS, type CurrencyRegion } from '@/lib/currency';

type Props = {
  enabledRegions: CurrencyRegion[];
  defaultRegion: CurrencyRegion;
  onEnabledChange: (regions: CurrencyRegion[]) => void;
  onDefaultChange: (region: CurrencyRegion) => void;
  /** Match onboarding field styles when provided. */
  labelClassName?: string;
  disabled?: boolean;
};

/** Admin-only storefront currency. Shoppers cannot switch currencies. */
export function StoreCurrencySettingsFields({
  defaultRegion,
  onEnabledChange,
  onDefaultChange,
  labelClassName = 'mb-2 block text-sm font-semibold text-foreground',
  disabled = false,
}: Props) {
  const selectCurrency = (region: CurrencyRegion) => {
    onDefaultChange(region);
    onEnabledChange([region]);
  };

  return (
    <div>
      <label htmlFor="currency-default-region" className={labelClassName}>
        Storefront currency
      </label>
      <p className="mb-3 text-sm text-foreground/65">
        Shoppers, checkout, and admin totals all follow this currency. Only store admin can
        change it.
      </p>
      <select
        id="currency-default-region"
        className="w-full rounded-xl border border-foreground/20 bg-contrast px-4 py-3 text-foreground"
        value={defaultRegion}
        disabled={disabled}
        onChange={(e) => selectCurrency(e.target.value as CurrencyRegion)}
      >
        {CURRENCY_REGIONS.map((r) => (
          <option key={r.region} value={r.region}>
            {r.label}
          </option>
        ))}
      </select>
    </div>
  );
}
