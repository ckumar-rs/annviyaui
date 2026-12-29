import {
  DEFAULT_CURRENCY_REGION,
  formatMoney,
  storeInputToCatalogUsd,
  type CurrencyRegion,
} from '@/lib/currency';

export const CUSTOMIZATION_TYPE_WRISTBAND = 'wristband';
export const WRISTBAND_NUMBER_MAX_LENGTH = 2;

/** Suggested copy for Admin → Variants when wristband customization is enabled (saved to DB on product save). */
export function wristbandSuggestedPolicy(region: CurrencyRegion = DEFAULT_CURRENCY_REGION): string {
  return (
    `Black and white wristbands are ${formatMoney(25, region)} with about 7–10 days production before shipping. `
    + `Color wristbands are an additional ${formatMoney(5, region)} (${formatMoney(30, region)} total) with about 10–12 days production before shipping. `
    + 'Shipping cost applies to all wristbands and is calculated at checkout.'
  );
}

export const WRISTBAND_SUGGESTED_POLICY = wristbandSuggestedPolicy();

export const IMAGE_OBJECT_POSITION_PRESETS: { value: string; label: string }[] = [
  { value: '', label: 'Default (centered)' },
  { value: 'center', label: 'Center' },
  { value: 'center 88%', label: 'Lower — show bottom text (towels)' },
  { value: 'center 35%', label: 'Higher — show top area (joggers)' },
];

export type ProductVariantConfigState = {
  colors: string[];
  sizes: string[];
  colorImages: Record<string, string>;
  /** name → #hex persisted in products.color_hex JSONB */
  colorHex: Record<string, string>;
  customizationType: string;
  colorSurcharge: string;
  noSurchargeColors: string[];
  customizationPolicy: string;
  imageObjectPosition: string;
};

export type ProductVariantApiPayload = {
  colors?: string[];
  sizes?: string[];
  colorImages?: Record<string, string>;
  colorHex?: Record<string, string>;
  customizationType?: string | null;
  colorSurcharge?: number;
  noSurchargeColors?: string[];
  customizationPolicy?: string | null;
  imageObjectPosition?: string | null;
};

export function isWristbandCustomizationType(type?: string | null): boolean {
  return (type || '').toLowerCase() === CUSTOMIZATION_TYPE_WRISTBAND;
}

export function applyWristbandDefaults(state: ProductVariantConfigState): ProductVariantConfigState {
  return {
    ...state,
    customizationType: CUSTOMIZATION_TYPE_WRISTBAND,
    customizationPolicy: state.customizationPolicy.trim() || WRISTBAND_SUGGESTED_POLICY,
  };
}

export function validateProductVariantConfig(state: ProductVariantConfigState): string | null {
  if (isWristbandCustomizationType(state.customizationType) && state.colors.length === 0) {
    return 'Wristband products need at least one band color';
  }
  const surcharge = state.colorSurcharge ? parseFloat(state.colorSurcharge) : 0;
  if (surcharge > 0 && state.colors.length === 0) {
    return 'Add at least one color when using a color surcharge';
  }
  if (surcharge < 0 || Number.isNaN(surcharge)) {
    return 'Color surcharge must be a valid amount';
  }
  return null;
}

function parseColorSurcharge(value: string): number {
  if (!value.trim()) return 0;
  const parsed = parseFloat(value);
  return Number.isNaN(parsed) || parsed < 0 ? 0 : parsed;
}

export function toProductVariantApiPayload(
  state: ProductVariantConfigState,
  mode: 'create' | 'update',
  region: CurrencyRegion = DEFAULT_CURRENCY_REGION
): ProductVariantApiPayload {
  const emptyCustomizationType = mode === 'update' ? '' : undefined;
  const payload: ProductVariantApiPayload = {
    colors: state.colors.length > 0 ? state.colors : mode === 'update' ? [] : undefined,
    sizes: state.sizes.length > 0 ? state.sizes : mode === 'update' ? [] : undefined,
    colorImages: state.colorImages,
    colorHex: state.colorHex,
    customizationType: state.customizationType || emptyCustomizationType,
    imageObjectPosition: state.imageObjectPosition.trim() || (mode === 'update' ? '' : undefined),
    colorSurcharge: storeInputToCatalogUsd(state.colorSurcharge, region) ?? 0,
    noSurchargeColors: state.noSurchargeColors,
  };

  if (isWristbandCustomizationType(state.customizationType)) {
    payload.customizationPolicy = state.customizationPolicy.trim() || null;
  } else if (mode === 'update') {
    payload.customizationPolicy = '';
  } else {
    payload.customizationPolicy = undefined;
  }

  return payload;
}

export function resolveProductImageStyle(
  imageObjectPosition?: string | null
): { objectPosition?: string } {
  const pos = imageObjectPosition?.trim();
  return pos ? { objectPosition: pos } : {};
}

/**
 * Infer swatch hex from the color *name text* (Black → dark, White → light).
 * Longer phrases win ("matte black", "rose gold", "navy blue").
 * Used when DB `color_hex` has no entry for that name.
 */
const COLOR_NAME_HEX: [string, string][] = [
  ['rose gold', '#B76E79'],
  ['space gray', '#4B5563'],
  ['space grey', '#4B5563'],
  ['matte black', '#111111'],
  ['jet black', '#0A0A0A'],
  ['navy blue', '#1E3A5F'],
  ['sky blue', '#38BDF8'],
  ['light blue', '#93C5FD'],
  ['dark blue', '#1E3A8A'],
  ['light gray', '#D1D5DB'],
  ['light grey', '#D1D5DB'],
  ['dark gray', '#4B5563'],
  ['dark grey', '#4B5563'],
  ['off white', '#F8F7F4'],
  ['starlight', '#F5F0E8'],
  ['midnight', '#0F172A'],
  ['charcoal', '#36454F'],
  ['graphite', '#4B5563'],
  ['titanium', '#8E8E93'],
  ['silver', '#C0C0C0'],
  ['clear', '#F1F5F9'],
  ['transparent', '#F1F5F9'],
  ['black', '#111111'],
  ['white', '#FFFFFF'],
  ['ivory', '#FFFFF0'],
  ['cream', '#FFFDD0'],
  ['beige', '#D4C4A8'],
  ['camel', '#C19A6B'],
  ['gray', '#9CA3AF'],
  ['grey', '#9CA3AF'],
  ['zacho grey', '#6B7280'],
  ['blue grey', '#64748B'],
  ['medium grey', '#6B7280'],
  ['ebony grey', '#2F2F2F'],
  ['charcoal grey', '#36454F'],
  ['melange black', '#1F1F1F'],
  ['navy', '#1E3A5F'],
  ['blue', '#2563EB'],
  ['denim blue', '#3B5998'],
  ['royal blue', '#1D4ED8'],
  ['blueberry', '#3B4C8A'],
  ['red', '#DC2626'],
  ['green', '#16A34A'],
  ['moss green', '#8A9A5B'],
  ['basil green', '#579229'],
  ['olive green', '#556B2F'],
  ['tea leaf olive', '#6B7C3C'],
  ['mehandi', '#4A5D23'],
  ['orange', '#EA580C'],
  ['pink', '#EC4899'],
  ['rose pink', '#E8A0BF'],
  ['dusty rose', '#DCAE96'],
  ['misty lilac', '#C8A2C8'],
  ['misty lillac', '#C8A2C8'],
  ['baby blue', '#89CFF0'],
  ['sea green', '#2E8B57'],
  ['purple', '#7C3AED'],
  ['violet', '#7C3AED'],
  ['yellow', '#EAB308'],
  ['brown', '#92400E'],
  ['seal brown', '#59260B'],
  ['sesame', '#C4A35A'],
  ['gold', '#D4AF37'],
  ['bronze', '#CD7F32'],
  ['copper', '#B87333'],
  ['teal', '#0D9488'],
  ['cyan', '#06B6D4'],
  ['magenta', '#D946EF'],
  ['maroon', '#7F1D1D'],
  ['olive', '#556B2F'],
  ['khaki', '#C3B091'],
  ['coral', '#FF7F50'],
  ['lavender', '#C4B5FD'],
  ['lilac', '#C8A2C8'],
  ['mint', '#A7F3D0'],
];

/** Infer #hex from color name text. Returns null if no known color word. */
export function inferHexFromColorName(color?: string | null): string | null {
  const raw = color?.trim().toLowerCase();
  if (!raw) return null;
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(raw)) {
    return raw.length === 4
      ? `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`.toUpperCase()
      : raw.toUpperCase();
  }

  // Prefer base neutrals over accents ("Active Black Orange" → black)
  const BASE = new Set([
    'black',
    'matte black',
    'jet black',
    'white',
    'off white',
    'gray',
    'grey',
    'navy',
    'navy blue',
    'charcoal',
    'midnight',
    'graphite',
    'silver',
    'titanium',
  ]);
  const matches: { phrase: string; hex: string; index: number; len: number }[] = [];
  for (const [phrase, hex] of COLOR_NAME_HEX) {
    const idx = raw.indexOf(phrase);
    if (idx >= 0) matches.push({ phrase, hex, index: idx, len: phrase.length });
  }
  if (matches.length === 0) return null;
  matches.sort((a, b) => {
    const aBase = BASE.has(a.phrase) ? 0 : 1;
    const bBase = BASE.has(b.phrase) ? 0 : 1;
    if (aBase !== bBase) return aBase - bBase;
    if (b.len !== a.len) return b.len - a.len;
    return a.index - b.index;
  });
  return matches[0].hex;
}

/**
 * Resolve swatch color: DB `colorHex` first, then infer from the color name text.
 */
export function resolveColorHex(
  color?: string | null,
  colorHex?: Record<string, string> | null
): string | null {
  if (!color?.trim()) return null;
  if (colorHex) {
    const direct = colorHex[color] ?? colorHex[color.trim()];
    if (direct?.trim()) return direct.trim();
    const lower = color.trim().toLowerCase();
    for (const [name, hex] of Object.entries(colorHex)) {
      if (name.toLowerCase() === lower && hex?.trim()) return hex.trim();
    }
  }
  return inferHexFromColorName(color);
}

/** Swatch fill: DB hex → name inference → neutral slate (unknown names only). */
export function colorNameToHex(
  color?: string | null,
  colorHex?: Record<string, string> | null
): string {
  return resolveColorHex(color, colorHex) ?? '#94A3B8';
}

export function isLightColorHex(cssColor: string): boolean {
  const hex = cssColor.trim().replace('#', '');
  if (hex.length !== 3 && hex.length !== 6) return false;
  const full =
    hex.length === 3
      ? hex
          .split('')
          .map((c) => c + c)
          .join('')
      : hex;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return false;
  return (r * 299 + g * 587 + b * 114) / 1000 > 186;
}
