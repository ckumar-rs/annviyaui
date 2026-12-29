import React from 'react';
import type { StorefrontSettings } from '@/services/storeSettingsService';

type Props = {
  settings: StorefrontSettings | null;
};

/** Footer badges — only instruments returned for this store’s gateway + COD. */
export const PaymentMethods: React.FC<Props> = ({ settings }) => {
  if (!settings) return null;

  const instruments = settings.acceptedPaymentInstruments;
  if (instruments.length === 0) return null;

  const securedBy = settings.paymentProviderDisplayName;
  const parts: string[] = [];
  if (settings.cardEnabled && securedBy) {
    parts.push(`Online payments secured by ${securedBy}`);
  }
  if (settings.codEnabled) {
    parts.push('Cash on Delivery available at checkout');
  }

  return (
    <div className="py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-4">
          <p className="text-sm text-foreground/70 mb-2 font-medium">Accepted payment methods</p>
          {parts.map((line) => (
            <p key={line} className="text-xs text-foreground/60">
              {line}
            </p>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {instruments.map((name) => (
            <span
              key={name}
              className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              {name}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
