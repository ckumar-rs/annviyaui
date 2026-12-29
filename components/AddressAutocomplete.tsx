import { useEffect, useRef, useState } from 'react';
import { useDebouncedValue } from '@/lib/useDebouncedValue';

export type AddressSuggestion = {
  label: string;
  addressLine1: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
};

type Props = {
  value: string;
  onChange: (value: string) => void;
  onSelect: (suggestion: AddressSuggestion) => void;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  required?: boolean;
  id?: string;
};

type NominatimResult = {
  display_name: string;
  address?: {
    house_number?: string;
    road?: string;
    pedestrian?: string;
    neighbourhood?: string;
    suburb?: string;
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    postcode?: string;
    country_code?: string;
  };
};

function mapResult(r: NominatimResult): AddressSuggestion {
  const a = r.address || {};
  const street = [a.house_number, a.road || a.pedestrian].filter(Boolean).join(' ').trim();
  const line1 = street || a.neighbourhood || a.suburb || r.display_name.split(',')[0] || '';
  return {
    label: r.display_name,
    addressLine1: line1,
    city: a.city || a.town || a.village || '',
    state: a.state || '',
    postalCode: a.postcode || '',
    country: (a.country_code || '').toUpperCase(),
  };
}

/** Free OSM Nominatim typeahead — fills street/city/state/postal/country. */
export function AddressAutocomplete({
  value,
  onChange,
  onSelect,
  placeholder = 'Start typing your street address',
  className = '',
  inputClassName = '',
  required,
  id,
}: Props) {
  const [open, setOpen] = useState(false);
  const [hits, setHits] = useState<AddressSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const debounced = useDebouncedValue(value, 350);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = debounced.trim();
    if (q.length < 4) {
      setHits([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&q=${encodeURIComponent(q)}`;
    fetch(url, {
      headers: { Accept: 'application/json' },
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((data: NominatimResult[]) => {
        if (cancelled) return;
        setHits(Array.isArray(data) ? data.map(mapResult) : []);
        setOpen(true);
      })
      .catch(() => {
        if (!cancelled) setHits([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debounced]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  return (
    <div ref={boxRef} className={`relative ${className}`}>
      <input
        id={id}
        type="text"
        value={value}
        required={required}
        autoComplete="street-address"
        placeholder={placeholder}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => hits.length > 0 && setOpen(true)}
        className={inputClassName}
      />
      {open && (hits.length > 0 || loading) && (
        <ul className="absolute z-30 mt-1 max-h-56 w-full overflow-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
          {loading && hits.length === 0 && (
            <li className="px-3 py-2 text-xs text-slate-500">Searching addresses…</li>
          )}
          {hits.map((h) => (
            <li key={h.label}>
              <button
                type="button"
                className="w-full px-3 py-2 text-left text-sm text-slate-800 hover:bg-teal-50"
                onClick={() => {
                  onSelect(h);
                  setOpen(false);
                }}
              >
                {h.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
