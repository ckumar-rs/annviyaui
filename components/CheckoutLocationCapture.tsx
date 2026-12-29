import { useCallback, useState } from 'react';
import type { CheckoutGeo } from '@/lib/checkoutLocation';

type Status = 'idle' | 'requesting' | 'granted' | 'denied' | 'unsupported';

type Props = {
  value: CheckoutGeo;
  onChange: (geo: CheckoutGeo) => void;
  className?: string;
};

/** Explicit delivery-location capture during checkout (shown before pay / COD). */
export function CheckoutLocationCapture({ value, onChange, className = '' }: Props) {
  const [status, setStatus] = useState<Status>(() => {
    if (typeof window === 'undefined' || !navigator.geolocation) return 'unsupported';
    if (value.checkoutLatitude != null && value.checkoutLongitude != null) return 'granted';
    return 'idle';
  });

  const request = useCallback(() => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setStatus('unsupported');
      return;
    }
    setStatus('requesting');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({
          checkoutLatitude: pos.coords.latitude,
          checkoutLongitude: pos.coords.longitude,
        });
        setStatus('granted');
      },
      () => {
        setStatus('denied');
        onChange({});
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60_000 }
    );
  }, [onChange]);

  const hasCoords = value.checkoutLatitude != null && value.checkoutLongitude != null;

  return (
    <div className={`rounded-xl border border-slate-200 bg-slate-50/80 p-4 ${className}`}>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-700/10 text-teal-800">
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.75}
              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.75}
              d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
            />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-slate-900">Delivery location</p>
          <p className="mt-0.5 text-xs text-slate-500">
            Share your device location so we can route and support your order accurately.
          </p>
          {hasCoords ? (
            <p className="mt-2 text-xs font-medium text-teal-800">
              Location captured ({value.checkoutLatitude!.toFixed(4)}, {value.checkoutLongitude!.toFixed(4)})
            </p>
          ) : status === 'denied' ? (
            <p className="mt-2 text-xs text-amber-700">
              Location permission denied. You can still place the order with your shipping address.
            </p>
          ) : status === 'unsupported' ? (
            <p className="mt-2 text-xs text-slate-500">Location is not available in this browser.</p>
          ) : (
            <p className="mt-2 text-xs text-slate-500">Recommended before payment.</p>
          )}
          <button
            type="button"
            onClick={request}
            disabled={status === 'requesting'}
            className="touch-manipulation mt-3 inline-flex items-center rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50 active:scale-95"
          >
            {status === 'requesting'
              ? 'Getting location…'
              : hasCoords
                ? 'Update location'
                : 'Share location'}
          </button>
        </div>
      </div>
    </div>
  );
}
