import { isLightColorHex, resolveColorHex } from '@/lib/productCustomization';

type ColorSwatchesProps = {
  colors: string[];
  /** name → hex from DB JSON (`product.colorHex`) */
  colorHex?: Record<string, string> | null;
  selected?: string;
  onSelect?: (color: string) => void;
  size?: 'sm' | 'md';
  interactive?: boolean;
  className?: string;
  maxVisible?: number;
  soldOut?: boolean;
  soldOutColors?: string[];
};

/** Color chips from DB names; fill only when hex exists in colorHex JSON. */
export function ColorSwatches({
  colors,
  colorHex,
  selected,
  onSelect,
  size = 'md',
  interactive = false,
  className = '',
  maxVisible = 8,
  soldOut = false,
  soldOutColors,
}: ColorSwatchesProps) {
  if (!colors?.length) return null;

  const visible = colors.slice(0, maxVisible);
  const overflow = colors.length - visible.length;
  const dim = size === 'sm' ? 'h-4 w-4' : 'h-7 w-7';
  const soldSet = new Set((soldOutColors || []).map((c) => c.trim().toLowerCase()));

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {visible.map((color) => {
        const hex = resolveColorHex(color, colorHex);
        const isSelected = selected === color;
        const light = hex ? isLightColorHex(hex) : true;
        const locked = soldOut || soldSet.has(color.trim().toLowerCase());
        const ring = isSelected
          ? 'ring-2 ring-teal-700 ring-offset-1'
          : 'ring-1 ring-slate-300/80';

        const swatchClass = `relative ${dim} shrink-0 rounded-full ${ring} ${
          !hex || light ? 'border border-slate-300' : ''
        } ${locked ? 'opacity-45' : ''}`;

        if (interactive && onSelect) {
          return (
            <button
              key={color}
              type="button"
              title={locked ? `${color} — sold out` : color}
              aria-label={locked ? `${color} sold out` : color}
              aria-pressed={isSelected}
              aria-disabled={locked || undefined}
              disabled={locked}
              onClick={() => {
                if (!locked) onSelect(color);
              }}
              className={`${swatchClass} swatch-pop variant-spring touch-manipulation disabled:cursor-not-allowed`}
              style={hex ? { backgroundColor: hex } : undefined}
            >
              {locked && (
                <span className="absolute inset-0 flex items-center justify-center" aria-hidden>
                  <span className="h-px w-[120%] rotate-45 bg-slate-600/70" />
                </span>
              )}
            </button>
          );
        }

        return (
          <span
            key={color}
            title={color}
            aria-label={color}
            className={swatchClass}
            style={hex ? { backgroundColor: hex } : undefined}
          />
        );
      })}
      {overflow > 0 && (
        <span className="text-[11px] font-medium text-slate-500">+{overflow}</span>
      )}
    </div>
  );
}
