import { useState, type FormEvent } from 'react';
import apiClient from '@/services/apiClient';
import { notificationService } from '@/services/notificationService';
import { getApiErrorMessage } from '@/lib/apiError';

type Props = {
  productId: string;
  className?: string;
};

export function BackInStockAlert({ productId, className = '' }: Props) {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiClient.post(`/products/${productId}/stock-alerts`, { email: email.trim() });
      setDone(true);
      notificationService.success("We'll email you when it's back");
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Could not save alert'));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <p className={`rounded-xl border border-teal-700/20 bg-teal-50 px-3 py-2.5 text-sm text-teal-900 ${className}`}>
        You&apos;re on the list — we&apos;ll email you when this is back in stock.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className={`rounded-xl border border-slate-200 bg-slate-50 p-3 ${className}`}>
      <p className="text-sm font-semibold text-slate-900">Out of stock</p>
      <p className="mt-0.5 text-xs text-slate-500">Get a one-time email when it returns.</p>
      <div className="mt-2 flex gap-2">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@email.com"
          className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={busy}
          className="touch-manipulation shrink-0 rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {busy ? '…' : 'Notify me'}
        </button>
      </div>
    </form>
  );
}
