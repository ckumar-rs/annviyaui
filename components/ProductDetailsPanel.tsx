import React, { useMemo, useState } from 'react';
import type { ProductDetailsContent } from '@/lib/productDescription';
import { ColorSwatches } from '@/components/ColorSwatches';

type Props = {
  details: ProductDetailsContent;
  productName: string;
  colors?: string[] | null;
  colorHex?: Record<string, string> | null;
  /** Compact bullets under the buy box (Amazon / Flipkart “Highlights”). */
  variant?: 'full' | 'highlights';
};

type TabId = 'highlights' | 'description' | 'specs';

/** Flipkart buy-box bullets are short titles — strip legacy "Title — body" glue. */
function shortHighlight(item: string): string {
  const raw = item.trim();
  if (raw.includes(' — ')) return raw.split(' — ', 1)[0].trim();
  if (raw.includes(' - ') && raw.split(' - ', 1)[0].split(/\s+/).length <= 8) {
    return raw.split(' - ', 1)[0].trim();
  }
  if (raw.length > 90) return `${raw.slice(0, 87).replace(/\s+\S*$/, '')}…`;
  return raw;
}

/**
 * Flipkart / Amazon PDP details pattern:
 * - Buy box: short Highlights bullets
 * - Tabs: Highlights | Description | Specifications
 * - Description: About + named feature sections
 * - Specs: key/value table (+ color swatches)
 */
export function ProductDetailsPanel({
  details,
  productName,
  colors,
  colorHex,
  variant = 'full',
}: Props) {
  const { json, text, specs } = details;
  const colorList = colors?.filter(Boolean) ?? [];

  const rawHighlights = json?.highlights?.filter(Boolean) ?? [];
  const highlightBullets = rawHighlights.map(shortHighlight).filter(Boolean);
  const about = (json?.about || json?.text || text || '').trim();
  const sections = json?.sections?.filter((s) => s.title && s.body) ?? [];

  const hasHighlights = highlightBullets.length > 0;
  const hasDescription = Boolean(about) || sections.length > 0;
  const hasSpecs = specs.length > 0 || colorList.length > 0;

  const tabs = useMemo(() => {
    const list: { id: TabId; label: string }[] = [];
    if (hasHighlights) list.push({ id: 'highlights', label: 'Highlights' });
    if (hasDescription) list.push({ id: 'description', label: 'Description' });
    if (hasSpecs) list.push({ id: 'specs', label: 'Specifications' });
    return list;
  }, [hasHighlights, hasDescription, hasSpecs]);

  const [tab, setTab] = useState<TabId>(tabs[0]?.id ?? 'description');
  const active = tabs.some((t) => t.id === tab) ? tab : tabs[0]?.id;

  if (variant === 'highlights') {
    if (!hasHighlights) return null;
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="font-display text-base font-bold text-slate-900">Highlights</h2>
        <ul className="mt-3 space-y-2">
          {highlightBullets.slice(0, 6).map((item) => (
            <li key={item} className="flex gap-2.5 text-sm leading-snug text-slate-700">
              <span className="mt-0.5 shrink-0 font-semibold text-teal-700" aria-hidden>
                ✓
              </span>
              <span className="min-w-0 break-words font-medium">{item}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (tabs.length === 0) return null;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div
        role="tablist"
        aria-label="Product details"
        className="flex gap-0 overflow-x-auto border-b border-slate-200 bg-slate-50"
      >
        {tabs.map((t) => {
          const selected = active === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setTab(t.id)}
              className={`shrink-0 touch-manipulation px-4 py-3 text-sm font-semibold transition-colors sm:px-6 ${
                selected
                  ? 'border-b-2 border-teal-700 bg-white text-teal-800'
                  : 'border-b-2 border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="p-4 sm:p-6">
        {active === 'highlights' && hasHighlights && (
          <section role="tabpanel" aria-label="Highlights">
            <ul className="grid gap-2.5 sm:grid-cols-2 sm:gap-x-8 sm:gap-y-2.5">
              {highlightBullets.map((item) => (
                <li key={item} className="flex gap-2.5 text-sm leading-snug text-slate-700 sm:text-[15px]">
                  <span className="mt-0.5 shrink-0 font-bold text-teal-700" aria-hidden>
                    ✓
                  </span>
                  <span className="min-w-0 break-words font-medium">{item}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {active === 'description' && hasDescription && (
          <section role="tabpanel" aria-label="Description" className="space-y-6">
            {about && (
              <div>
                <h3 className="font-display text-sm font-bold uppercase tracking-wide text-slate-500">
                  About this item
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-700 sm:text-[15px] whitespace-pre-line break-words">
                  {about}
                </p>
              </div>
            )}
            {sections.map((section) => (
              <div key={section.title} className="border-t border-slate-100 pt-5 first:border-t-0 first:pt-0">
                <h3 className="font-display text-base font-bold text-slate-900">
                  {shortHighlight(section.title)}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-700 sm:text-[15px] whitespace-pre-line break-words">
                  {section.body}
                </p>
              </div>
            ))}
          </section>
        )}

        {active === 'specs' && hasSpecs && (
          <section role="tabpanel" aria-label="Specifications">
            <p className="mb-3 text-xs text-slate-500 break-words">{productName}</p>
            <dl className="overflow-hidden rounded-xl border border-slate-200">
              {specs.map((row, i) => (
                <div
                  key={row.label}
                  className={`grid grid-cols-1 gap-1 px-3 py-2.5 text-sm sm:grid-cols-[11rem_1fr] sm:gap-4 ${
                    i % 2 === 0 ? 'bg-slate-50' : 'bg-white'
                  }`}
                >
                  <dt className="font-medium text-slate-500">{row.label}</dt>
                  <dd className="min-w-0 break-words text-slate-800">{row.value}</dd>
                </div>
              ))}
              {colorList.length > 0 && (
                <div
                  className={`grid grid-cols-1 gap-2 px-3 py-2.5 text-sm sm:grid-cols-[11rem_1fr] sm:gap-4 ${
                    specs.length % 2 === 0 ? 'bg-slate-50' : 'bg-white'
                  }`}
                >
                  <dt className="font-medium text-slate-500">Available colors</dt>
                  <dd className="min-w-0">
                    <ColorSwatches colors={colorList} colorHex={colorHex} size="md" maxVisible={16} />
                    <p className="mt-1.5 text-xs text-slate-500 break-words">{colorList.join(', ')}</p>
                  </dd>
                </div>
              )}
            </dl>
          </section>
        )}
      </div>
    </div>
  );
}
