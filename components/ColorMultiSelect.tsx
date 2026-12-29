'use client';

import { useState } from 'react';
import { inferHexFromColorName } from '@/lib/productCustomization';

type ColorMultiSelectProps = {
  selected: string[];
  colorHex?: Record<string, string>;
  onChange: (colors: string[], colorHex: Record<string, string>) => void;
  label?: string;
  optional?: boolean;
};

/**
 * Admin input: color name + hex stored to DB JSON.
 * Hex defaults from the color name text (Black → #111) when typing.
 */
export function ColorMultiSelect({
  selected,
  colorHex = {},
  onChange,
  label = 'Available Colors',
  optional = true,
}: ColorMultiSelectProps) {
  const [name, setName] = useState('');
  const [hex, setHex] = useState('#111111');
  const [hexTouched, setHexTouched] = useState(false);

  const addColor = () => {
    const trimmed = name.trim();
    if (!trimmed || selected.includes(trimmed)) return;
    const resolved = hexTouched ? hex : inferHexFromColorName(trimmed) || hex;
    const nextHex = { ...colorHex, [trimmed]: resolved };
    onChange([...selected, trimmed], nextHex);
    setName('');
    setHexTouched(false);
    setHex('#111111');
  };

  const removeColor = (color: string) => {
    const nextColors = selected.filter((c) => c !== color);
    const nextHex = { ...colorHex };
    delete nextHex[color];
    onChange(nextColors, nextHex);
  };

  const setColorHex = (color: string, next: string) => {
    onChange(selected, { ...colorHex, [color]: next });
  };

  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-foreground">
        {label}
        {optional && <span className="ml-1 text-xs font-normal text-foreground/50">(optional)</span>}
      </label>

      <div className="mb-3 flex flex-wrap gap-2">
        {selected.map((color) => (
          <div
            key={color}
            className="inline-flex items-center gap-2 rounded-full border border-foreground/20 bg-foreground/5 px-3 py-1.5 text-sm text-foreground"
          >
            <input
              type="color"
              value={colorHex[color] || inferHexFromColorName(color) || '#64748B'}
              onChange={(e) => setColorHex(color, e.target.value)}
              className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
              title={`Hex for ${color}`}
              aria-label={`Hex for ${color}`}
            />
            <span className="max-w-[10rem] truncate">{color}</span>
            <span className="font-mono text-[10px] text-foreground/60">
              {colorHex[color] || inferHexFromColorName(color) || '—'}
            </span>
            <button
              type="button"
              onClick={() => removeColor(color)}
              className="text-foreground/60 hover:text-foreground"
              aria-label={`Remove ${color}`}
            >
              ×
            </button>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={name}
          onChange={(e) => {
            const next = e.target.value;
            setName(next);
            if (!hexTouched) {
              setHex(inferHexFromColorName(next) || '#64748B');
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addColor();
            }
          }}
          placeholder="Color name (e.g. Black, Matte Black)"
          className="min-w-[12rem] flex-1 rounded-xl border border-foreground/20 bg-contrast px-3 py-2 text-sm text-foreground"
        />
        <input
          type="color"
          value={hex}
          onChange={(e) => {
            setHexTouched(true);
            setHex(e.target.value);
          }}
          className="h-10 w-10 cursor-pointer rounded-lg border border-foreground/20 bg-transparent p-1"
          aria-label="Color hex"
        />
        <button
          type="button"
          onClick={addColor}
          className="rounded-xl bg-button px-4 py-2 text-sm font-semibold text-button-text hover:bg-button-200"
        >
          Add color
        </button>
      </div>
    </div>
  );
}
