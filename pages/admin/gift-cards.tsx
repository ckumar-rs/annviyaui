import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { AdminShell } from '@/components/admin/AdminShell';
import { SEO } from '@/components/SEO';
import { AdminListSkeleton } from '@/components/skeletons/AppSkeletons';
import { useAuth } from '@/context/AuthContext';
import { canManageStore } from '@/lib/storeAccess';
import { giftCardService, type GiftCard } from '@/services/giftCardService';
import { notificationService } from '@/services/notificationService';
import { getApiErrorMessage } from '@/lib/apiError';
import { useCurrency } from '@/context/CurrencyContext';
import { catalogUsdToStoreInput, storeInputToCatalogUsd } from '@/lib/currency';

export default function AdminGiftCardsPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const { format, region, code } = useCurrency();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [cards, setCards] = useState<GiftCard[]>([]);
  const [amount, setAmount] = useState(() => catalogUsdToStoreInput(25, region));
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');

  const load = async () => {
    const list = await giftCardService.list();
    setCards(list);
  };

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !canManageStore(user)) {
      router.replace(isAuthenticated ? '/' : '/login?redirect=' + encodeURIComponent('/admin/gift-cards'));
      return;
    }
    load()
      .catch((err) => notificationService.error(getApiErrorMessage(err, 'Failed to load gift cards')))
      .finally(() => setLoading(false));
  }, [authLoading, isAuthenticated, user, router]);

  const onIssue = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await giftCardService.issue({
        amount: storeInputToCatalogUsd(amount, region) ?? 0,
        recipientEmail: email.trim() || undefined,
        note: note.trim() || undefined,
      });
      notificationService.success('Gift card issued');
      setEmail('');
      setNote('');
      await load();
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Could not issue gift card'));
    } finally {
      setBusy(false);
    }
  };

  if (authLoading || !isAuthenticated || !canManageStore(user)) {
    return (
      <AdminShell>
        <div className="flex min-h-[50vh] items-center justify-center">
          <AdminListSkeleton />
        </div>
      </AdminShell>
    );
  }

  return (
    <AdminShell>
      <SEO title="Gift cards" noindex />
      <div className="page-shell py-8 max-w-5xl mx-auto px-4 overflow-x-hidden">
        <h1 className="text-3xl font-bold text-foreground mt-2 mb-2">Gift cards</h1>
        <p className="text-foreground/70 mb-6">
          Issue codes or store credit. Customers apply a code at checkout. Growth and Pro plans.
        </p>

        <form
          onSubmit={onIssue}
          className="mb-8 grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-foreground/10 bg-contrast p-4 min-w-0"
        >
          <label className="text-sm text-foreground/80">
            Amount ({code})
            <input
              type="number"
              min={1}
              step="0.01"
              required
              className="mt-1 w-full rounded-xl border border-foreground/20 bg-primary px-3 py-2"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>
          <label className="text-sm text-foreground/80">
            Recipient email (optional)
            <input
              type="email"
              className="mt-1 w-full rounded-xl border border-foreground/20 bg-primary px-3 py-2"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="text-sm text-foreground/80 sm:col-span-2">
            Note
            <input
              className="mt-1 w-full rounded-xl border border-foreground/20 bg-primary px-3 py-2"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="touch-manipulation rounded-xl bg-button text-button-text px-4 py-2.5 text-sm font-semibold disabled:opacity-40 sm:col-span-2"
          >
            Issue gift card
          </button>
        </form>

        {loading ? (
          <AdminListSkeleton />
        ) : cards.length === 0 ? (
          <p className="text-sm text-foreground/60">No gift cards yet.</p>
        ) : (
          <ul className="space-y-3">
            {cards.map((c) => (
              <li
                key={c.id}
                className="rounded-xl border border-foreground/10 px-4 py-3 min-w-0"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-mono text-sm font-semibold text-foreground break-all">{c.code}</p>
                  <p className="tabular-nums text-sm text-foreground">
                    {format(c.balance)} / {format(c.initialBalance)}
                  </p>
                </div>
                <p className="mt-1 text-xs text-foreground/60">
                  {c.status}
                  {c.recipientEmail ? ` · ${c.recipientEmail}` : ''}
                  {c.note ? ` · ${c.note}` : ''}
                </p>
                {c.status === 'Active' ? (
                  <button
                    type="button"
                    className="mt-2 touch-manipulation text-xs font-semibold text-red-700"
                    onClick={async () => {
                      try {
                        await giftCardService.setStatus(c.id, 'Disabled');
                        await load();
                      } catch (err) {
                        notificationService.error(getApiErrorMessage(err, 'Disable failed'));
                      }
                    }}
                  >
                    Disable
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </AdminShell>
  );
}
