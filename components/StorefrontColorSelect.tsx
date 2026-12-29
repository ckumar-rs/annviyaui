import { isLightColorHex, resolveColorHex } from '@/lib/productCustomization';

type StorefrontColorSelectProps = {
  id?: string;
  label?: string;
  colors: string[];
  colorHex?: Record<string, string> | null;
  value?: string;
  onChange: (color: string) => void;
  required?: boolean;
  hint?: string;
  /** When true, all swatches are locked (product OOS). */
  soldOut?: boolean;
  /** Optional per-color sold-out set (name match). */
  soldOutColors?: string[];
};

export function StorefrontColorSelect({
  id = 'product-color',
  label = 'Color',
  colors,
  colorHex,
  value,
  onChange,
  required = false,
  hint = 'Product photo updates when you pick a color.',
  soldOut = false,
  soldOutColors,
}: StorefrontColorSelectProps) {
  if (colors.length === 0) return null;

  const soldSet = new Set((soldOutColors || []).map((c) => c.trim().toLowerCase()));

  return (
    <div>
      <p id={`${id}-label`} className="mb-2 block text-lg font-semibold text-slate-900">
        {label}
        {required && <span className="text-sm font-normal text-teal-700"> *</span>}
      </p>

      <div
        role="listbox"
        aria-labelledby={`${id}-label`}
        aria-required={required || undefined}
        className="flex flex-wrap gap-2"
      >
        {colors.map((color) => {
          const hex = resolveColorHex(color, colorHex);
          const selected = value === color;
          const light = hex ? isLightColorHex(hex) : true;
          const locked = soldOut || soldSet.has(color.trim().toLowerCase());
          return (
            <button
              key={color}
              type="button"
              role="option"
              aria-selected={selected}
              aria-disabled={locked || undefined}
              disabled={locked}
              onClick={() => {
                if (!locked) onChange(color);
              }}
              className={`variant-spring inline-flex max-w-full items-center gap-2 rounded-full border px-3 py-2 text-sm font-medium touch-manipulation ${
                locked
                  ? 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400 opacity-60'
                  : selected
                    ? 'border-teal-700 bg-teal-50 text-teal-900 ring-2 ring-teal-700/30'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-teal-600/40'
              }`}
            >
              <span className="relative h-4 w-4 shrink-0">
                <span
                  className={`absolute inset-0 rounded-full ring-1 ring-black/15 ${
                    !hex || light ? 'border border-slate-300' : ''
                  }`}
                  style={hex ? { backgroundColor: hex } : undefined}
                  aria-hidden
                />
                {locked && (
                  <span
                    className="absolute inset-0 flex items-center justify-center"
                    aria-hidden
                  >
                    <span className="h-px w-full rotate-45 bg-slate-500/80" />
                  </span>
                )}
              </span>
              <span className="min-w-0 break-words">
                {color}
                {locked ? ' · Sold out' : ''}
              </span>
            </button>
          );
        })}
      </div>

      <select
        id={id}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        disabled={soldOut}
      >
        <option value="" disabled>
          Select a color
        </option>
        {colors.map((color) => (
          <option key={color} value={color} disabled={soldSet.has(color.trim().toLowerCase())}>
            {color}
          </option>
        ))}
      </select>

      {hint && <p className="mt-2 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
