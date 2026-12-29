import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { PlatformShell } from '@/components/admin/PlatformShell';
import { SEO } from '@/components/SEO';
import { PlatformPageSkeleton } from '@/components/skeletons/AppSkeletons';
import { useAuth } from '@/context/AuthContext';
import { canManagePlatform } from '@/lib/storeAccess';
import { getApiErrorMessage } from '@/lib/apiError';
import { notificationService } from '@/services/notificationService';
import { PlatformHealth, platformService } from '@/services/platformService';

function statusClass(status: string) {
  if (status === 'ok') return 'bg-emerald-500/15 text-emerald-800 border-emerald-400/30';
  if (status === 'error') return 'bg-red-500/15 text-red-800 border-red-400/30';
  return 'bg-amber-500/15 text-amber-900 border-amber-400/30';
}

export default function PlatformHealthPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [health, setHealth] = useState<PlatformHealth | null>(null);

  const load = async () => {
    setHealth(await platformService.getHealth());
  };

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !canManagePlatform(user)) {
      router.replace(isAuthenticated ? '/' : '/platform/login');
      return;
    }
    load()
      .catch((err) => notificationService.error(getApiErrorMessage(err, 'Health check failed')))
      .finally(() => setLoading(false));
  }, [authLoading, isAuthenticated, user, router]);

  if (authLoading || loading) {
    return (
      <PlatformShell>
        <div className="flex justify-center py-24">
          <PlatformPageSkeleton variant="dashboard" />
        </div>
      </PlatformShell>
    );
  }

  return (
    <PlatformShell>
      <SEO title="Platform health" noindex />
      <div className="page-shell py-8 max-w-3xl mx-auto px-4 overflow-x-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-foreground mt-2 mb-2">Health</h1>
            <p className="text-foreground/70">
              Overall:{' '}
              <span className="font-semibold uppercase text-foreground">{health?.overall || '—'}</span>
              {health?.checkedAt ? (
                <span className="text-foreground/50">
                  {' '}
                  · {new Date(health.checkedAt).toLocaleString()}
                </span>
              ) : null}
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            className="touch-manipulation rounded-xl border border-foreground/20 px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
            onClick={() => {
              setBusy(true);
              load()
                .catch((err) =>
                  notificationService.error(getApiErrorMessage(err, 'Refresh failed'))
                )
                .finally(() => setBusy(false));
            }}
          >
            Re-check
          </button>
        </div>

        <ul className="space-y-2">
          {(health?.checks ?? []).map((c) => (
            <li
              key={c.name}
              className={`rounded-2xl border px-4 py-3 bg-contrast ${statusClass(c.status)}`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold text-foreground">{c.name}</p>
                <span className="text-[10px] uppercase tracking-wide font-bold">{c.status}</span>
              </div>
              <p className="text-sm text-foreground/70 mt-1 break-words">{c.detail}</p>
            </li>
          ))}
        </ul>
      </div>
    </PlatformShell>
  );
}
