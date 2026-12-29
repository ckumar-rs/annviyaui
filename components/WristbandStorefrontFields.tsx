import { Product } from '@/services/productService';
import { useCurrency } from '@/context/CurrencyContext';
import { WRISTBAND_NUMBER_MAX_LENGTH } from '@/lib/productCustomization';
import {
  storefrontInputClassName,
  storefrontSelectClassName,
} from '@/lib/storefrontFormStyles';

const selectClassName = `${storefrontSelectClassName} max-w-md text-slate-900`;

const selectStyle = {
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
  backgroundRepeat: 'no-repeat' as const,
  backgroundPosition: 'right 12px center',
};

type WristbandStorefrontFieldsProps = {
  product: Product;
  selectedColor?: string;
  onSelectedColorChange: (color: string) => void;
  customNumber: string;
  onCustomNumberChange: (value: string) => void;
  writingColor: string;
  onWritingColorChange: (value: string) => void;
  colorSurchargeAmount: number;
  showPricingNote?: boolean;
};

export function WristbandStorefrontFields({
  product,
  selectedColor,
  onSelectedColorChange,
  customNumber,
  onCustomNumberChange,
  writingColor,
  onWritingColorChange,
  colorSurchargeAmount,
  showPricingNote = true,
}: WristbandStorefrontFieldsProps) {
  const { format } = useCurrency();
  const colors = product.colors ?? [];
  const hasSurchargeConfig = (product.colorSurcharge ?? 0) > 0;

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      {product.customizationPolicy && (
        <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">
          {product.customizationPolicy}
        </p>
      )}

      {colors.length > 0 && (
        <div>
          <label htmlFor="wristband-band-color" className="mb-2 block text-lg font-semibold text-slate-900">
            Band color <span className="text-sm font-normal text-teal-700">*</span>
          </label>
          <select
            id="wristband-band-color"
            value={selectedColor ?? ''}
            onChange={(e) => onSelectedColorChange(e.target.value)}
            className={selectClassName}
            style={selectStyle}
            required
          >
            <option value="" disabled>
              Select band color
            </option>
            {colors.map((color) => (
              <option key={color} value={color} className="bg-white text-slate-900">
                {color}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label htmlFor="wristband-number" className="mb-2 block text-lg font-semibold text-slate-900">
          Number <span className="text-sm font-normal text-teal-700">*</span>
        </label>
        <input
          id="wristband-number"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={WRISTBAND_NUMBER_MAX_LENGTH}
          value={customNumber}
          onChange={(e) =>
            onCustomNumberChange(
              e.target.value.replace(/\D/g, '').slice(0, WRISTBAND_NUMBER_MAX_LENGTH)
            )
          }
          placeholder="e.g. 23"
          className={`${storefrontInputClassName} max-w-md text-slate-900 placeholder-slate-400`}
          required
        />
        <p className="mt-1 text-xs text-slate-500">
          Digits only, max {WRISTBAND_NUMBER_MAX_LENGTH} characters
        </p>
      </div>

      {colors.length > 0 && (
        <div>
          <label htmlFor="wristband-writing-color" className="mb-2 block text-lg font-semibold text-slate-900">
            Writing color <span className="text-sm font-normal text-teal-700">*</span>
          </label>
          <select
            id="wristband-writing-color"
            value={writingColor}
            onChange={(e) => onWritingColorChange(e.target.value)}
            className={selectClassName}
            style={selectStyle}
            required
          >
            {colors.map((color) => (
              <option key={color} value={color} className="bg-white text-slate-900">
                {color}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-slate-500">Same color options as the band</p>
        </div>
      )}

      {showPricingNote && hasSurchargeConfig && (
        <p className="border-t border-slate-100 pt-3 text-sm leading-relaxed text-slate-600">
          {product.noSurchargeColors?.length
            ? `Colors ${product.noSurchargeColors.join(' and ')} are included in the base price. `
            : ''}
          Other colors add {format(product.colorSurcharge!)} to the unit price
          {colorSurchargeAmount > 0
            ? ` (${format(colorSurchargeAmount)} included in the price shown above).`
            : '.'}{' '}
          Shipping is calculated at checkout.
        </p>
      )}
    </div>
  );
}
