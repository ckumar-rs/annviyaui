import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { AdminShell } from '@/components/admin/AdminShell';
import { SEO } from '@/components/SEO';
import { AdminListSkeleton } from '@/components/skeletons/AppSkeletons';
import { EmptyState } from '@/components/EmptyState';
import { useAuth } from '@/context/AuthContext';
import { canManageStore } from '@/lib/storeAccess';
import {
  storeSupportTicketService,
  type StoreSupportTicket,
} from '@/services/storeSupportTicketService';
import { notificationService } from '@/services/notificationService';
import { getApiErrorMessage } from '@/lib/apiError';
import { adminDashboardHref } from '@/lib/adminDashboard';

const STATUSES = ['Open', 'InProgress', 'Resolved', 'Closed'] as const;

export default function AdminSupportPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<StoreSupportTicket[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState<StoreSupportTicket | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const data = await storeSupportTicketService.list({
      status: statusFilter || undefined,
      page: 1,
      pageSize: 50,
    });
    setRows(data.tickets);
  };

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !canManageStore(user)) {
      router.replace(isAuthenticated ? '/' : '/login?redirect=' + encodeURIComponent('/admin/support'));
      return;
    }
    load()
      .catch((err) => notificationService.error(getApiErrorMessage(err, 'Failed to load tickets')))
      .finally(() => setLoading(false));
  }, [authLoading, isAuthenticated, user, router, statusFilter]);

  const openTicket = (t: StoreSupportTicket) => {
    setSelected(t);
    setAdminNote(t.adminNote || '');
  };

  const save = async (status?: string) => {
    if (!selected) return;
    setBusy(true);
    try {
      const updated = await storeSupportTicketService.update(selected.id, {
        status: status || selected.status,
        adminNote,
      });
      setSelected(updated);
      setRows((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      notificationService.success('Ticket updated');
    } catch (err) {
      notificationService.error(getApiErrorMessage(err, 'Update failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell>
      <SEO title="Support tickets" noindex />
      <div className="page-shell max-w-5xl space-y-6 overflow-x-hidden py-8">
        <div>
          <Link href={adminDashboardHref()} className="text-sm font-medium text-button hover:underline">
            ← Dashboard
          </Link>
          <h1 className="mt-3 text-3xl font-bold text-foreground">Support tickets</h1>
          <p className="mt-1 text-foreground/65">
            Requests from the storefront contact form and help flows.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter('')}
            className={`rounded-full px-3 py-1.5 text-sm font-medium touch-manipulation ${
              !statusFilter ? 'bg-slate-900 text-white' : 'border border-foreground/15 bg-contrast'
            }`}
          >
            All
          </button>
          {STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium touch-manipulation ${
                statusFilter === s ? 'bg-slate-900 text-white' : 'border border-foreground/15 bg-contrast'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <AdminListSkeleton />
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            title="No support tickets"
            description="When customers submit the contact form, tickets appear here."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
            <ul className="space-y-2 lg:col-span-2">
              {rows.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => openTicket(t)}
                    className={`w-full rounded-2xl border px-4 py-3 text-left touch-manipulation ${
                      selected?.id === t.id
                        ? 'border-teal-700/40 bg-teal-50/80'
                        : 'border-foreground/10 bg-contrast hover:border-foreground/20'
                    }`}
                  >
                    <p className="truncate font-semibold text-foreground">{t.subject}</p>
                    <p className="mt-1 truncate text-xs text-foreground/60">
                      {t.name} · {t.status} · {new Date(t.createdAt).toLocaleString()}
                    </p>
                  </button>
                </li>
              ))}
            </ul>

            <div className="min-w-0 rounded-2xl border border-foreground/10 bg-contrast p-4 sm:p-5 lg:col-span-3">
              {!selected ? (
                <p className="text-sm text-foreground/60">Select a ticket to view details.</p>
              ) : (
                <div className="space-y-4">
                  <div>
                    <h2 className="break-words text-xl font-bold text-foreground">{selected.subject}</h2>
                    <p className="mt-1 text-sm text-foreground/65">
                      {selected.name} &lt;{selected.email}&gt; · {selected.status} · {selected.priority}
                    </p>
                    {selected.orderCode ? (
                      <p className="mt-1 text-xs text-foreground/55">Order: {selected.orderCode}</p>
                    ) : null}
                  </div>
                  <div className="rounded-xl border border-foreground/10 bg-foreground/[0.02] p-3 text-sm whitespace-pre-wrap text-foreground">
                    {selected.body}
                  </div>
                  <label className="block text-sm font-semibold text-foreground">
                    Admin note
                    <textarea
                      value={adminNote}
                      onChange={(e) => setAdminNote(e.target.value)}
                      rows={3}
                      className="mt-1.5 w-full rounded-xl border border-foreground/20 bg-contrast px-3 py-2 text-sm"
                    />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {STATUSES.map((s) => (
                      <button
                        key={s}
                        type="button"
                        disabled={busy}
                        onClick={() => void save(s)}
                        className="rounded-xl border border-foreground/15 px-3 py-2 text-xs font-semibold touch-manipulation disabled:opacity-40"
                      >
                        Mark {s}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void save()}
                      className="rounded-xl bg-button px-3 py-2 text-xs font-semibold text-button-text touch-manipulation disabled:opacity-40"
                    >
                      Save note
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
