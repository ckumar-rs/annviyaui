import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { PlatformShell } from '@/components/admin/PlatformShell';
import { EmptyState } from '@/components/platform/EmptyState';
import { SEO } from '@/components/SEO';
import { PlatformPageSkeleton } from '@/components/skeletons/AppSkeletons';
import { useAuth } from '@/context/AuthContext';
import { canManagePlatform } from '@/lib/storeAccess';
import { getApiErrorMessage } from '@/lib/apiError';
import { notificationService } from '@/services/notificationService';
import { PlatformAuditLog, platformService } from '@/services/platformService';

export default function PlatformAuditPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<PlatformAuditLog[]>([]);
  const [action, setAction] = useState('');
  const [entityType, setEntityType] = useState('');

  const load = () =>
    platformService
      .listAudit({
        action: action || undefined,
        entityType: entityType || undefined,
        take: 150,
      })
      .then(setRows);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !canManagePlatform(user)) {
      router.replace(isAuthenticated ? '/' : '/platform/login');
      return;
    }
    load()
      .catch((err) => notificationService.error(getApiErrorMessage(err, 'Failed to load audit')))
      .finally(() => setLoading(false));
  }, [authLoading, isAuthenticated, user, router, action, entityType]);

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
      <SEO title="Audit log" noindex />
      <div className="page-shell py-8 max-w-6xl mx-auto px-4 overflow-x-hidden">
        <h1 className="text-3xl font-bold text-foreground mt-2 mb-2">Audit log</h1>
        <p className="text-foreground/70 mb-6">Platform operator actions across tenants and catalog.</p>

        <div className="flex flex-wrap gap-3 mb-6">
          <input
            className="rounded-xl border border-foreground/20 bg-contrast px-3 py-2 text-sm"
            placeholder="Filter action…"
            value={action}
            onChange={(e) => setAction(e.target.value)}
          />
          <input
            className="rounded-xl border border-foreground/20 bg-contrast px-3 py-2 text-sm"
            placeholder="Filter entity type…"
            value={entityType}
            onChange={(e) => setEntityType(e.target.value)}
          />
          <button
            type="button"
            className="touch-manipulation rounded-xl border border-foreground/20 px-3 py-2 text-sm font-semibold"
            onClick={async () => {
              try {
                const blob = await platformService.exportAuditCsv({
                  action: action || undefined,
                  entityType: entityType || undefined,
                  take: 2000,
                });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'platform-audit.csv';
                a.click();
                URL.revokeObjectURL(url);
              } catch (err) {
                notificationService.error(getApiErrorMessage(err, 'Export failed'));
              }
            }}
          >
            Export CSV
          </button>
        </div>

        {rows.length === 0 ? (
          <EmptyState title="No audit events" description="Actions appear here as operators change the control plane." />
        ) : (
          <ul className="space-y-3">
            {rows.map((r) => (
              <li key={r.id} className="rounded-2xl border border-foreground/10 bg-contrast p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-semibold text-foreground">
                    {r.action}{' '}
                    <span className="text-xs font-normal text-foreground/50">
                      {r.entityType}
                      {r.entityId ? ` · ${r.entityId}` : ''}
                    </span>
                  </p>
                  <p className="text-xs text-foreground/50 tabular-nums">
                    {new Date(r.createdAt).toLocaleString()}
                  </p>
                </div>
                <p className="mt-1 text-sm text-foreground/70">
                  {r.actorEmail || r.actorName || 'System'} · {r.scope}
                </p>
                {r.detailsJson ? (
                  <pre className="mt-2 overflow-x-auto rounded-lg bg-foreground/5 p-2 text-xs text-foreground/60">
                    {r.detailsJson}
                  </pre>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </PlatformShell>
  );
}
