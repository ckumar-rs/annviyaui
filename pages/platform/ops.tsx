import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { PlatformShell } from '@/components/admin/PlatformShell';
import { SEO } from '@/components/SEO';
import { PlatformPageSkeleton } from '@/components/skeletons/AppSkeletons';
import { EmptyState } from '@/components/platform/EmptyState';
import {
  PlatformBtn,
  PlatformPage,
  PlatformPageHeader,
  MoreItem,
  MoreMenu,
} from '@/components/platform/ui';
import { Check, Clock, Play, RefreshCw } from '@/components/platform/icons';
import { useAuth } from '@/context/AuthContext';
import { canManagePlatform } from '@/lib/storeAccess';
import { getApiErrorMessage } from '@/lib/apiError';
import { notificationService } from '@/services/notificationService';
import {
  PlatformOpsInbox,
  PlatformOpsItem,
  platformService,
} from '@/services/platformService';

const KIND_LABEL: Record<string, string> = {
  StuckOnboarding: 'Onboarding',
  PendingTls: 'TLS',
  UnpaidInvoice: 'Collections',
  NearLimit: 'Usage',
  OverLimit: 'Usage',
  UrgentTicket: 'Support',
  Suspended: 'Tenant',
};

function severityDot(severity: string) {
  if (severity === 'high') return 'bg-red-500';
  if (severity === 'low') return 'bg-foreground/30';
  return 'bg-amber-500';
}

export default function PlatformOpsPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [inbox, setInbox] = useState<PlatformOpsInbox | null>(null);
  const [kindFilter, setKindFilter] = useState('all');

  const load = async () => {
    const data = await platformService.getOpsInbox();
    setInbox(data);
  };

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !canManagePlatform(user)) {
      router.replace(isAuthenticated ? '/' : '/platform/login');
      return;
    }
    load()
      .catch((err) => notificationService.error(getApiErrorMessage(err, 'Failed to load ops inbox')))
      .finally(() => setLoading(false));
  }, [authLoading, isAuthenticated, user, router]);

  const kinds = useMemo(() => {
    const set = new Set((inbox?.items ?? []).map((i) => i.kind));
    return Array.from(set).sort();
  }, [inbox]);

  const filtered = useMemo(() => {
    const items = inbox?.items ?? [];
    if (kindFilter === 'all') return items;
    return items.filter((i) => i.kind === kindFilter);
  }, [inbox, kindFilter]);

  const runJobs = async () => {
    setBusy(true);
    try {
      const r = await platformService.runOpsJobs();
      notificationService.success(
        `Jobs done — renewals ${r.renewalsCreated}, grace ${r.graceSuspensions}, TLS ${r.dnsTlsUpdated}, fee invoices ${r.feeInvoicesCreated}`
      );
      await load();
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Ops jobs failed'));
    } finally {
      setBusy(false);
    }
  };

  const dismiss = async (item: PlatformOpsItem, mode: 'ack' | 'snooze') => {
    setBusy(true);
    try {
      if (mode === 'ack') {
        await platformService.ackOpsItem({
          kind: item.kind,
          tenantId: item.tenantId,
          entityId: item.entityId,
        });
        notificationService.success('Acknowledged (7d)');
      } else {
        await platformService.snoozeOpsItem({
          kind: item.kind,
          tenantId: item.tenantId,
          entityId: item.entityId,
          hours: 24,
        });
        notificationService.success('Snoozed 24h');
      }
      await load();
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Update failed'));
    } finally {
      setBusy(false);
    }
  };

  if (authLoading || loading) {
    return (
      <PlatformShell>
        <div className="flex justify-center py-24">
          <PlatformPageSkeleton />
        </div>
      </PlatformShell>
    );
  }

  return (
    <PlatformShell>
      <SEO title="Ops inbox" noindex />
      <PlatformPage>
        <PlatformPageHeader
          title="Ops inbox"
          description={
            inbox
              ? `${inbox.totalCount} open${inbox.highCount > 0 ? ` · ${inbox.highCount} high` : ''}`
              : 'Onboarding, TLS, collections, usage, and support.'
          }
          actions={
            <>
              <PlatformBtn
                variant="ghost"
                disabled={busy}
                onClick={() => {
                  setBusy(true);
                  load()
                    .catch((err) =>
                      notificationService.error(getApiErrorMessage(err, 'Refresh failed'))
                    )
                    .finally(() => setBusy(false));
                }}
              >
                <RefreshCw className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
                Refresh
              </PlatformBtn>
              <PlatformBtn variant="primary" disabled={busy} onClick={runJobs}>
                <Play className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
                Run jobs
              </PlatformBtn>
            </>
          }
        />

        <div className="flex flex-wrap gap-1.5 mb-5">
          <button
            type="button"
            onClick={() => setKindFilter('all')}
            className={`touch-manipulation rounded-md px-2.5 py-1 text-xs font-semibold ${
              kindFilter === 'all'
                ? 'bg-button text-button-text'
                : 'text-foreground/60 hover:bg-foreground/5'
            }`}
          >
            All
          </button>
          {kinds.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKindFilter(k)}
              className={`touch-manipulation rounded-md px-2.5 py-1 text-xs font-semibold ${
                kindFilter === k
                  ? 'bg-button text-button-text'
                  : 'text-foreground/60 hover:bg-foreground/5'
              }`}
            >
              {KIND_LABEL[k] || k}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="Inbox clear"
            description="Nothing needs attention. Run jobs if renewals or TLS may be stuck."
          />
        ) : (
          <ul className="rounded-lg border border-foreground/10 bg-contrast divide-y divide-foreground/8">
            {filtered.map((item: PlatformOpsItem, idx) => (
              <li
                key={`${item.kind}-${item.entityId || item.tenantId || idx}`}
                className="px-3.5 py-3 flex gap-3 items-start min-w-0"
              >
                <span
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${severityDot(item.severity)}`}
                  title={item.severity}
                  aria-label={item.severity}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mb-0.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-foreground/40">
                      {KIND_LABEL[item.kind] || item.kind}
                    </span>
                    {item.createdAt ? (
                      <span className="text-[11px] text-foreground/35">
                        {new Date(item.createdAt).toLocaleString()}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm font-semibold text-foreground break-words leading-snug">
                    {item.title}
                  </p>
                  <p className="text-xs text-foreground/55 mt-0.5 break-words">
                    <span className="text-foreground/70">
                      {item.storeName || item.tenantName || '—'}
                    </span>
                    {item.detail ? ` · ${item.detail}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Link
                    href={item.href || '/platform'}
                    className="touch-manipulation rounded-md bg-button text-button-text px-2.5 py-1.5 text-xs font-semibold"
                  >
                    Open
                  </Link>
                  <MoreMenu iconOnly>
                    <MoreItem disabled={busy} onClick={() => void dismiss(item, 'snooze')}>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3 w-3" strokeWidth={2} aria-hidden />
                        Snooze 24h
                      </span>
                    </MoreItem>
                    <MoreItem disabled={busy} onClick={() => void dismiss(item, 'ack')}>
                      <span className="inline-flex items-center gap-1.5">
                        <Check className="h-3 w-3" strokeWidth={2} aria-hidden />
                        Acknowledge
                      </span>
                    </MoreItem>
                  </MoreMenu>
                </div>
              </li>
            ))}
          </ul>
        )}
      </PlatformPage>
    </PlatformShell>
  );
}
