import type { StorefrontSettings } from '@/services/storeSettingsService';

type Props = {
  className?: string;
  settings?: StorefrontSettings | null;
};

/** Amazon/Flipkart-style trust row — payment line follows configured gateway. */
export function TrustStrip({ className = '', settings = null }: Props) {
  const secured =
    settings?.cardEnabled && settings.paymentProviderDisplayName
      ? `${settings.paymentProviderDisplayName} encrypted payments`
      : settings?.codEnabled
        ? 'Cash on delivery available'
        : 'Secure checkout';

  const items = [
    {
      title: 'Secure checkout',
      sub: secured,
      icon: (
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.75}
          d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
        />
      ),
    },
    {
      title: 'Easy returns',
      sub: 'Hassle-free support',
      icon: (
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.75}
          d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
        />
      ),
    },
    {
      title: 'Fast dispatch',
      sub: 'Tracked when available',
      icon: (
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.75}
          d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0"
        />
      ),
    },
    {
      title: 'Live catalog',
      sub: 'Stock updates in realtime',
      icon: (
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.75}
          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      ),
    },
  ];

  return (
    <div className={`border-b border-slate-200/80 bg-white ${className}`}>
      <div className="page-shell grid grid-cols-2 gap-x-4 gap-y-5 py-5 sm:grid-cols-4 sm:gap-6 sm:py-6">
        {items.map((item) => (
          <div key={item.title} className="flex min-w-0 items-start gap-3">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-teal-700/[0.08] text-teal-800 ring-1 ring-teal-700/10">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {item.icon}
              </svg>
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold tracking-tight text-slate-900">{item.title}</p>
              <p className="mt-0.5 text-xs leading-snug text-slate-500 break-words">{item.sub}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
