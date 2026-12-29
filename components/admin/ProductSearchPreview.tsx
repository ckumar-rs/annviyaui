import { useEffect, useState } from 'react';
import { useStoreBrand } from '@/context/StoreBrandContext';
import { useCurrency } from '@/context/CurrencyContext';

const TITLE_MAX = 60;
const DESCRIPTION_MAX = 155;

function clip(text: string, max: number) {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

/** Approximates how the product page appears in a search engine result. */
export function ProductSearchPreview({
  name,
  description,
  path,
  price,
  inStock,
}: {
  name: string;
  description: string;
  path: string;
  price: number;
  inStock: boolean;
}) {
  const { storeName } = useStoreBrand();
  const { format } = useCurrency();
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    setOrigin(window.location.host);
  }, []);

  const fullTitle = `${name || 'Product name'} | ${storeName}`;
  const titleTooLong = fullTitle.length > TITLE_MAX;
  const descriptionTooLong = description.trim().length > DESCRIPTION_MAX;

  return (
    <section className="mt-6 rounded-2xl border border-foreground/10 bg-contrast p-4 sm:p-5">
      <h3 className="text-sm font-semibold text-foreground">Search result preview</h3>
      <p className="text-xs text-foreground/50 mt-0.5">
        Roughly how this product appears on Google. Edit the name and description to improve it.
      </p>

      <div className="mt-4 rounded-xl bg-white p-4 text-left min-w-0 overflow-hidden">
        <p className="text-xs text-[#202124] truncate">
          {origin || 'your-store.com'}
          <span className="text-[#5f6368]">{path.replace(/\//g, ' › ')}</span>
        </p>
        <p className="mt-1 text-lg leading-snug text-[#1a0dab] break-words">{clip(fullTitle, TITLE_MAX)}</p>
        <p className="mt-1 text-sm text-[#4d5156] break-words">
          {description.trim() ? clip(description, DESCRIPTION_MAX) : 'Add a product description to show a snippet here.'}
        </p>
        {Number.isFinite(price) && price > 0 ? (
          <p className="mt-1 text-xs text-[#4d5156]">
            {format(price)} · {inStock ? 'In stock' : 'Out of stock'}
          </p>
        ) : null}
      </div>

      <ul className="mt-3 space-y-1 text-xs">
        <li className={titleTooLong ? 'text-amber-600' : 'text-emerald-600'}>
          Title {fullTitle.length}/{TITLE_MAX} characters{titleTooLong ? ' — search engines will cut it off' : ''}
        </li>
        <li className={descriptionTooLong ? 'text-amber-600' : 'text-emerald-600'}>
          {descriptionTooLong
            ? `Description is ${description.trim().length} characters; Google shows about ${DESCRIPTION_MAX}, so put key selling points first`
            : `Description ${description.trim().length}/${DESCRIPTION_MAX} characters`}
        </li>
      </ul>
    </section>
  );
}
