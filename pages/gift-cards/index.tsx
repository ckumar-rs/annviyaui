import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { Layout } from '@/components/Layout';
import { SEO } from '@/components/SEO';
import { useStoreBrand, brandPageTitle } from '@/context/StoreBrandContext';
import { giftCardService } from '@/services/giftCardService';
import { getApiErrorMessage } from '@/lib/apiError';
import { notificationService } from '@/services/notificationService';
import { useCurrency } from '@/context/CurrencyContext';

const PRESETS = [25, 50, 75, 100] as const;

export default function GiftCardsPage() {
  const { storeName, config } = useStoreBrand();
  const { format, convertFromUsd, convertToUsd, code } = useCurrency();
  const enabled = config?.giftCardsEnabled === true;

  const [lookupCode, setLookupCode] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupResult, setLookupResult] = useState<{
    maskedCode: string;
    balance: number;
    currency: string;
    status: string;
  } | null>(null);

  const [amount, setAmount] = useState(50);
  const [customAmount, setCustomAmount] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [purchaserEmail, setPurchaserEmail] = useState('');
  const [buyBusy, setBuyBusy] = useState(false);

  const resolvedAmountUsd = customAmount.trim()
    ? Math.max(5, Math.min(1000, convertToUsd(Number(customAmount) || 0)))
    : amount;
  const minStore = Math.ceil(convertFromUsd(5));
  const maxStore = Math.floor(convertFromUsd(1000));

  const onLookup = async (e: FormEvent) => {
    e.preventDefault();
    if (!lookupCode.trim()) return;
    setLookupBusy(true);
    setLookupResult(null);
    try {
      const r = await giftCardService.lookup(lookupCode.trim());
      setLookupResult(r);
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Could not find that gift card'));
    } finally {
      setLookupBusy(false);
    }
  };

  const onBuy = async (e: FormEvent) => {
    e.preventDefault();
    if (resolvedAmountUsd < 5) {
      notificationService.error(`Minimum gift card is ${format(5)}`);
      return;
    }
    setBuyBusy(true);
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const session = await giftCardService.startPurchaseCheckout({
        amount: resolvedAmountUsd,
        recipientEmail: recipientEmail.trim() || undefined,
        purchaserEmail: purchaserEmail.trim() || recipientEmail.trim() || undefined,
        successUrl: `${origin}/gift-cards/success?session_id={CHECKOUT_SESSION_ID}`,
        cancelUrl: `${origin}/gift-cards`,
      });
      if (!session.url) throw new Error('Checkout URL missing');
      window.location.href = session.url;
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Could not start gift card checkout'));
      setBuyBusy(false);
    }
  };

  return (
    <>
      <SEO
        title={brandPageTitle('Gift cards', storeName)}
        description={`Buy or check an ${storeName || 'Annviya'} gift card for rice orders.`}
      />
      <Layout>
        <div className="page-shell max-w-3xl py-10 space-y-10 overflow-x-hidden">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-teal-800/80">Gift cards</p>
            <h1 className="mt-2 font-display text-3xl font-bold text-slate-900 sm:text-4xl">
              Give credit. Check balance.
            </h1>
            <p className="mt-3 max-w-xl text-slate-600">
              Buy a digital gift card for someone (or yourself), or look up an existing code.
            </p>
          </div>

          {!enabled ? (
            <div className="rounded-2xl border border-amber-200/80 bg-amber-50/90 px-5 py-6 text-sm text-amber-950">
              <p className="font-semibold text-amber-950">Gift cards aren&apos;t available yet</p>
              <p className="mt-1.5 text-amber-950/80">
                This store&apos;s plan doesn&apos;t include gift cards. You can still browse the catalog.
              </p>
              <Link
                href="/products"
                className="mt-4 inline-flex touch-manipulation rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white"
              >
                Continue shopping
              </Link>
            </div>
          ) : (
            <>
              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
                <h2 className="text-lg font-semibold text-slate-900">Check balance</h2>
                <form onSubmit={onLookup} className="flex flex-col gap-3 sm:flex-row sm:items-end">
                  <label className="block flex-1 text-sm text-slate-600">
                    Gift card code
                    <input
                      value={lookupCode}
                      onChange={(e) => setLookupCode(e.target.value.toUpperCase())}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-slate-900"
                      placeholder="XXXX-XXXX-XXXX"
                      autoComplete="off"
                      required
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={lookupBusy}
                    className="touch-manipulation rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
                  >
                    {lookupBusy ? 'Checking…' : 'Check'}
                  </button>
                </form>
                {lookupResult ? (
                  <div className="rounded-xl border border-teal-200 bg-teal-50/80 px-4 py-3 text-sm text-teal-950">
                    <p>
                      <span className="font-semibold">{lookupResult.maskedCode}</span> ·{' '}
                      {lookupResult.status}
                    </p>
                    <p className="mt-1 text-lg font-bold tabular-nums">
                      {format(lookupResult.balance)}
                    </p>
                  </div>
                ) : null}
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
                <h2 className="text-lg font-semibold text-slate-900">Buy a gift card</h2>
                <form onSubmit={onBuy} className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {PRESETS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          setAmount(p);
                          setCustomAmount('');
                        }}
                        className={`touch-manipulation rounded-full px-4 py-2 text-sm font-semibold ${
                          !customAmount && amount === p
                            ? 'bg-teal-700 text-white'
                            : 'border border-slate-200 bg-slate-50 text-slate-800'
                        }`}
                      >
                        {format(p)}
                      </button>
                    ))}
                  </div>
                  <label className="block text-sm text-slate-600">
                    Custom amount ({code})
                    <input
                      type="number"
                      min={minStore}
                      max={maxStore}
                      step={1}
                      value={customAmount}
                      onChange={(e) => setCustomAmount(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-slate-900"
                      placeholder={`Or enter ${format(5)}–${format(1000)}`}
                    />
                  </label>
                  <label className="block text-sm text-slate-600">
                    Recipient email (optional)
                    <input
                      type="email"
                      value={recipientEmail}
                      onChange={(e) => setRecipientEmail(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-slate-900"
                      placeholder="friend@email.com"
                    />
                  </label>
                  <label className="block text-sm text-slate-600">
                    Your email for the receipt
                    <input
                      type="email"
                      value={purchaserEmail}
                      onChange={(e) => setPurchaserEmail(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-slate-900"
                      placeholder="you@email.com"
                    />
                  </label>
                  <p className="text-sm text-slate-500">
                    Paying <span className="font-semibold tabular-nums text-slate-800">{format(resolvedAmountUsd)}</span>{' '}
                    via secure card checkout.
                  </p>
                  <button
                    type="submit"
                    disabled={buyBusy}
                    className="touch-manipulation w-full rounded-xl bg-button px-4 py-3 text-sm font-semibold text-button-text disabled:opacity-40 sm:w-auto"
                  >
                    {buyBusy ? 'Redirecting…' : 'Buy gift card'}
                  </button>
                </form>
              </section>
            </>
          )}
        </div>
      </Layout>
    </>
  );
}
